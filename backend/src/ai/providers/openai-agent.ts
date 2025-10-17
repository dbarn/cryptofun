import OpenAI from 'openai';
import {
  AgentRequest,
  AgentResponse,
  AgentResponseSchema,
  AgentMessage
} from '@project/shared';
import { createLogger, LoggerInstance } from '@project/shared';
import type { AiAgent, AgentInvokeOptions } from '../ai-agent.interface';
import { AgentError, normalizeAgentError } from '../agent-error';

export interface OpenAiAgentConfig {
  apiKey?: string;
  model: string;
  baseUrl?: string;
  name?: string;
  organization?: string;
}

export interface OpenAiAgentDependencies {
  client?: OpenAI;
  logger?: LoggerInstance;
}

type OpenAiMessageContent = string | Array<{ type?: string; text?: string }> | null | undefined;

const stringifyContent = (content: OpenAiMessageContent): string => {
  if (typeof content === 'string') {
    return content;
  }

  if (!content) {
    return '';
  }

  if (!Array.isArray(content)) {
    return String(content);
  }

  return content
    .map((part) => {
      if (typeof part === 'string') {
        return part;
      }

      if (part?.text) {
        return part.text;
      }

      return JSON.stringify(part);
    })
    .join('\n');
};

const extractStatusCode = (error: unknown): number | undefined => {
  if (typeof error !== 'object' || error === null) {
    return undefined;
  }

  const candidate = error as {
    status?: number;
    statusCode?: number;
    response?: {
      status?: number;
    };
  };

  return candidate.status ?? candidate.statusCode ?? candidate.response?.status;
};

export class OpenAiAgent implements AiAgent {
  public readonly name: string;
  public readonly supportsStreaming = false;
  public readonly model: string;

  private readonly logger: LoggerInstance;
  private readonly config: OpenAiAgentConfig;
  private client: OpenAI | null;

  constructor(config: OpenAiAgentConfig, dependencies: OpenAiAgentDependencies = {}) {
    this.config = config;
    this.name = config.name ?? 'openai';
    this.model = config.model;
    this.logger = dependencies.logger ?? createLogger('OpenAiAgent');

    if (dependencies.client) {
      this.client = dependencies.client;
    } else if (config.apiKey) {
      this.client = new OpenAI({
        apiKey: config.apiKey,
        baseURL: config.baseUrl,
        organization: config.organization
      });
    } else {
      this.client = null;
    }
  }

  isAvailable(): boolean {
    return this.client !== null;
  }

  supports(request: AgentRequest): boolean {
    if (!this.isAvailable()) {
      return false;
    }

    return !request.agent || request.agent === this.name;
  }

  async invoke(request: AgentRequest, options: AgentInvokeOptions = {}): Promise<AgentResponse> {
    if (!this.client) {
      throw new AgentError('OpenAI agent is not configured. Set OPENAI_API_KEY to enable it.', {
        agent: this.name,
        code: 'OPENAI_NOT_CONFIGURED',
        retryable: false,
        details: {
          requestedAgent: request.agent
        }
      });
    }

    try {
      const completion = await this.client.chat.completions.create(
        {
          model: this.model,
          messages: request.messages.map((message) => this.transformMessage(message)),
          temperature: request.temperature,
          max_tokens: request.maxTokens
        },
        {
          signal: options.signal
        }
      );

      const choice = completion.choices[0];

      if (!choice?.message) {
        throw new AgentError('OpenAI did not return a completion choice.', {
          agent: this.name,
          code: 'OPENAI_NO_CHOICE',
          retryable: true,
          details: {
            completion
          }
        });
      }

      const content = stringifyContent(choice.message.content);

      if (!content) {
        throw new AgentError('OpenAI returned an empty message.', {
          agent: this.name,
          code: 'OPENAI_EMPTY_RESPONSE',
          retryable: true,
          details: {
            choice
          }
        });
      }

      const response = AgentResponseSchema.parse({
        id: completion.id,
        agent: this.name,
        createdAt: typeof completion.created === 'number' ? new Date(completion.created * 1000) : new Date(),
        message: {
          role: 'assistant',
          content
        },
        usage: completion.usage
          ? {
              promptTokens: completion.usage.prompt_tokens ?? 0,
              completionTokens: completion.usage.completion_tokens ?? 0,
              totalTokens: completion.usage.total_tokens ?? 0
            }
          : undefined,
        raw: completion
      });

      this.logger.info('OpenAI agent completed request', {
        requestId: options.requestId,
        model: this.model,
        usage: response.usage
      });

      return response;
    } catch (error) {
      const statusCode = extractStatusCode(error);
      const normalized = normalizeAgentError(error, {
        agent: this.name,
        code: 'OPENAI_INVOCATION_FAILED',
        retryable: typeof statusCode === 'number' ? statusCode >= 500 : true,
        statusCode,
        details: {
          model: this.model
        }
      });

      this.logger.error('OpenAI agent invocation failed', {
        requestId: options.requestId,
        error: normalized.toPayload()
      });

      throw normalized;
    }
  }

  private transformMessage(message: AgentMessage) {
    return {
      role: message.role,
      content: message.content,
      name: message.name
    };
  }
}
