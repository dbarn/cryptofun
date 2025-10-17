import type { AgentRequest, AgentResponse } from '@project/shared';

export interface AgentInvokeOptions {
  requestId?: string;
  signal?: AbortSignal;
  metadata?: Record<string, unknown>;
}

export interface AiAgent {
  readonly name: string;
  readonly model?: string;
  readonly supportsStreaming?: boolean;
  isAvailable(): boolean;
  supports(request: AgentRequest): boolean;
  invoke(request: AgentRequest, options?: AgentInvokeOptions): Promise<AgentResponse>;
}
