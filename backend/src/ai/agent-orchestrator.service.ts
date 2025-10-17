import { Injectable } from '@nestjs/common';
import {
  AgentRequest,
  AgentRequestSchema,
  AgentResponse,
  AgentResponseSchema,
  createLogger,
  LoggerInstance
} from '@project/shared';
import { AiAgent, AgentInvokeOptions } from './ai-agent.interface';
import { AgentError, normalizeAgentError } from './agent-error';
import { AgentOrchestratorConfig } from './agent.config';

interface InvocationContext {
  agent: string;
  attempt: number;
  requestId: string;
}

@Injectable()
export class AgentOrchestratorService {
  private readonly logger: LoggerInstance;

  constructor(
    private readonly registry: AiAgent[],
    private readonly config: AgentOrchestratorConfig,
    logger: LoggerInstance = createLogger('AgentOrchestratorService')
  ) {
    this.logger = logger;
  }

  listAgents(): string[] {
    return this.registry.filter((agent) => agent.isAvailable()).map((agent) => agent.name);
  }

  async invoke(request: AgentRequest, options: AgentInvokeOptions = {}): Promise<AgentResponse> {
    const parsedRequest = AgentRequestSchema.parse(request);
    const requestId = this.resolveRequestId(options.requestId ?? parsedRequest.id);
    const candidates = this.resolveCandidates(parsedRequest);

    if (candidates.length === 0) {
      throw new AgentError('No AI agents are available to handle the request.', {
        agent: 'orchestrator',
        code: 'NO_AGENT_AVAILABLE',
        retryable: false,
        details: {
          requestId,
          registeredAgents: this.registry.map((agent) => ({
            name: agent.name,
            available: agent.isAvailable()
          }))
        }
      });
    }

    const errors: AgentError[] = [];
    const maxAttempts = Math.max(1, this.config.maxRetriesPerAgent + 1);

    for (const agent of candidates) {
      for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        const context: InvocationContext = { agent: agent.name, attempt, requestId };
        this.auditInvocationStart(parsedRequest, context);

        try {
          const response = await agent.invoke(parsedRequest, {
            ...options,
            requestId
          });

          const parsedResponse = AgentResponseSchema.parse(response);

          this.auditInvocationSuccess(parsedResponse, context);
          return parsedResponse;
        } catch (error) {
          const normalized = normalizeAgentError(error, {
            agent: agent.name,
            code: 'AGENT_INVOCATION_FAILED',
            retryable: false,
            details: {
              attempt,
              requestId
            }
          });

          this.auditInvocationFailure(normalized, context);

          const shouldRetry = normalized.retryable && attempt < maxAttempts;

          if (!shouldRetry) {
            errors.push(normalized);
            break;
          }

          await this.delay(this.config.retryDelayMs);
        }
      }
    }

    throw new AgentError('All AI agents failed to satisfy the request.', {
      agent: 'orchestrator',
      code: 'AGENT_ORCHESTRATION_FAILED',
      retryable: false,
      details: {
        requestId,
        errors: errors.map((error) => error.toPayload())
      }
    });
  }

  private resolveCandidates(request: AgentRequest): AiAgent[] {
    const availableAgents = this.registry.filter((agent) => agent.isAvailable());
    if (availableAgents.length === 0) {
      return [];
    }

    const order = this.buildPreferredOrder(request.agent);

    const candidates: AiAgent[] = [];
    const visited = new Set<string>();

    const addAgent = (agent?: AiAgent) => {
      if (!agent) {
        return;
      }

      if (visited.has(agent.name)) {
        return;
      }

      if (!agent.supports(request)) {
        return;
      }

      visited.add(agent.name);
      candidates.push(agent);
    };

    for (const agentName of order) {
      const agent = availableAgents.find((candidate) => candidate.name === agentName);
      addAgent(agent);
    }

    for (const agent of availableAgents) {
      addAgent(agent);
    }

    return candidates;
  }

  private buildPreferredOrder(requestedAgent?: string): string[] {
    const order: string[] = [];

    if (requestedAgent) {
      order.push(requestedAgent);
    }

    for (const agent of this.config.preferredAgents) {
      if (!order.includes(agent)) {
        order.push(agent);
      }
    }

    return order;
  }

  private resolveRequestId(requestId?: string): string {
    if (requestId) {
      return requestId;
    }

    return `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }

  private async delay(milliseconds: number): Promise<void> {
    if (milliseconds <= 0) {
      return;
    }

    await new Promise((resolve) => setTimeout(resolve, milliseconds));
  }

  private auditInvocationStart(request: AgentRequest, context: InvocationContext): void {
    if (!this.config.logRequests) {
      return;
    }

    this.logger.info('Invoking AI agent', {
      requestId: context.requestId,
      agent: context.agent,
      attempt: context.attempt,
      request: this.sanitizeRequest(request)
    });
  }

  private auditInvocationSuccess(response: AgentResponse, context: InvocationContext): void {
    if (!this.config.logResponses) {
      return;
    }

    this.logger.info('AI agent produced response', {
      requestId: context.requestId,
      agent: context.agent,
      attempt: context.attempt,
      response: this.sanitizeResponse(response)
    });
  }

  private auditInvocationFailure(error: AgentError, context: InvocationContext): void {
    this.logger.warn('AI agent invocation failed', {
      requestId: context.requestId,
      agent: context.agent,
      attempt: context.attempt,
      error: error.toPayload()
    });
  }

  private sanitizeRequest(request: AgentRequest) {
    return {
      id: request.id,
      agent: request.agent,
      metadata: request.metadata,
      tags: request.tags,
      temperature: request.temperature,
      maxTokens: request.maxTokens,
      messages: request.messages.map((message) => ({
        role: message.role,
        name: message.name,
        content: message.content
      })),
      context: request.context
    };
  }

  private sanitizeResponse(response: AgentResponse) {
    return {
      id: response.id,
      agent: response.agent,
      createdAt: response.createdAt,
      message: response.message,
      usage: response.usage
    };
  }
}
