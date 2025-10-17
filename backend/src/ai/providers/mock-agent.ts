import { AgentRequest, AgentResponse, AgentResponseSchema, AgentMessage } from '@project/shared';
import { createLogger, LoggerInstance } from '@project/shared';
import type { AiAgent, AgentInvokeOptions } from '../ai-agent.interface';

export type MockAgentBehavior = 'echo' | 'static';

export interface MockAgentOptions {
  name?: string;
  logger?: LoggerInstance;
  behavior?: MockAgentBehavior;
  staticResponse?: string;
}

export class MockAgent implements AiAgent {
  public readonly name: string;
  public readonly supportsStreaming = false;

  private readonly logger: LoggerInstance;
  private readonly behavior: MockAgentBehavior;
  private readonly staticResponse: string;

  constructor(options: MockAgentOptions = {}) {
    this.name = options.name ?? 'mock';
    this.logger = options.logger ?? createLogger('MockAgent');
    this.behavior = options.behavior ?? 'echo';
    this.staticResponse = options.staticResponse ?? 'This is a mock agent response.';
  }

  isAvailable(): boolean {
    return true;
  }

  supports(request: AgentRequest): boolean {
    if (!request.agent) {
      return true;
    }

    return request.agent === this.name;
  }

  async invoke(request: AgentRequest, options: AgentInvokeOptions = {}): Promise<AgentResponse> {
    const responseContent = this.buildResponseContent(request.messages);

    const response = AgentResponseSchema.parse({
      id: `${this.name}-${Date.now()}`,
      agent: this.name,
      createdAt: new Date(),
      message: {
        role: 'assistant',
        content: responseContent
      },
      raw: {
        behavior: this.behavior,
        requestId: options.requestId
      }
    });

    this.logger.debug('Mock agent generated response', {
      requestId: options.requestId,
      agent: this.name
    });

    return response;
  }

  private buildResponseContent(messages: AgentMessage[]): string {
    if (this.behavior === 'static') {
      return this.staticResponse;
    }

    const lastUserMessage = [...messages].reverse().find((message) => message.role === 'user');

    if (!lastUserMessage) {
      return 'No user message found in the conversation.';
    }

    return `Echo: ${lastUserMessage.content}`;
  }
}
