import { describe, expect, it, vi } from 'vitest';
import type { AgentRequest, AgentResponse, LoggerInstance } from '@project/shared';
import { AgentOrchestratorService } from '../../src/ai/agent-orchestrator.service';
import type { AgentOrchestratorConfig } from '../../src/ai/agent.config';
import type { AiAgent } from '../../src/ai/ai-agent.interface';
import { AgentError } from '../../src/ai/agent-error';

const baseRequest: AgentRequest = {
  messages: [
    {
      role: 'user',
      content: 'Hello agent'
    }
  ]
};

const createTestLogger = (): LoggerInstance => {
  const childMock = vi.fn<Parameters<LoggerInstance['child']>, LoggerInstance>();
  const logger: LoggerInstance = {
    level: 'debug',
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    setLevel: vi.fn(),
    child: childMock
  };

  childMock.mockReturnValue(logger);
  return logger;
};

const defaultConfig: AgentOrchestratorConfig = {
  defaultAgent: 'mock',
  preferredAgents: ['mock', 'openai'],
  maxRetriesPerAgent: 1,
  retryDelayMs: 0,
  logRequests: true,
  logResponses: true
};

const createAgentResponse = (agent: string, content = 'response'): AgentResponse => ({
  id: `${agent}-response`,
  agent,
  createdAt: new Date(),
  message: {
    role: 'assistant',
    content
  }
});

const createAgentStub = (overrides: Partial<AiAgent> = {}): AiAgent => ({
  name: 'stub-agent',
  model: undefined,
  supportsStreaming: false,
  isAvailable: () => true,
  supports: () => true,
  invoke: vi.fn(),
  ...overrides
});

describe('AgentOrchestratorService', () => {
  it('returns the first successful agent response', async () => {
    const logger = createTestLogger();
    const primaryAgent = createAgentStub({
      name: 'primary',
      invoke: vi.fn(async () => createAgentResponse('primary'))
    });
    const secondaryAgent = createAgentStub({
      name: 'secondary',
      invoke: vi.fn(async () => createAgentResponse('secondary'))
    });

    const orchestrator = new AgentOrchestratorService(
      [primaryAgent, secondaryAgent],
      {
        ...defaultConfig,
        preferredAgents: ['primary', 'secondary']
      },
      logger
    );

    const response = await orchestrator.invoke(baseRequest);

    expect(response.agent).toBe('primary');
    expect(primaryAgent.invoke).toHaveBeenCalledTimes(1);
    expect(secondaryAgent.invoke).not.toHaveBeenCalled();
    expect(logger.info).toHaveBeenCalled();
  });

  it('falls back to the next agent when the preferred one fails', async () => {
    const logger = createTestLogger();
    const failingAgent = createAgentStub({
      name: 'unstable',
      invoke: vi.fn(async () => {
        throw new AgentError('boom', {
          agent: 'unstable',
          code: 'FAIL',
          retryable: false
        });
      })
    });

    const fallbackAgent = createAgentStub({
      name: 'resilient',
      invoke: vi.fn(async () => createAgentResponse('resilient', 'fallback'))
    });

    const orchestrator = new AgentOrchestratorService(
      [failingAgent, fallbackAgent],
      {
        ...defaultConfig,
        preferredAgents: ['unstable', 'resilient'],
        maxRetriesPerAgent: 0
      },
      logger
    );

    const response = await orchestrator.invoke(baseRequest);

    expect(response.agent).toBe('resilient');
    expect(fallbackAgent.invoke).toHaveBeenCalledTimes(1);
    expect(logger.warn).toHaveBeenCalled();
  });

  it('retries an agent when the error is retryable before falling back', async () => {
    const logger = createTestLogger();
    let attempts = 0;
    const flakyAgent = createAgentStub({
      name: 'flaky',
      invoke: vi.fn(async () => {
        attempts += 1;
        if (attempts === 1) {
          throw new AgentError('Transient failure', {
            agent: 'flaky',
            code: 'TEMP',
            retryable: true
          });
        }

        return createAgentResponse('flaky', 'recovered');
      })
    });

    const backupAgent = createAgentStub({
      name: 'backup',
      invoke: vi.fn(async () => createAgentResponse('backup'))
    });

    const orchestrator = new AgentOrchestratorService(
      [flakyAgent, backupAgent],
      {
        ...defaultConfig,
        preferredAgents: ['flaky', 'backup'],
        maxRetriesPerAgent: 2
      },
      logger
    );

    const response = await orchestrator.invoke(baseRequest);

    expect(response.agent).toBe('flaky');
    expect(flakyAgent.invoke).toHaveBeenCalledTimes(2);
    expect(backupAgent.invoke).not.toHaveBeenCalled();
  });

  it('throws an aggregated error when all agents fail', async () => {
    const logger = createTestLogger();
    const errorFactory = (agent: string) =>
      new AgentError('Permanent failure', {
        agent,
        code: 'FAIL',
        retryable: false
      });

    const firstAgent = createAgentStub({
      name: 'first',
      invoke: vi.fn(async () => {
        throw errorFactory('first');
      })
    });

    const secondAgent = createAgentStub({
      name: 'second',
      invoke: vi.fn(async () => {
        throw errorFactory('second');
      })
    });

    const orchestrator = new AgentOrchestratorService(
      [firstAgent, secondAgent],
      {
        ...defaultConfig,
        preferredAgents: ['first', 'second'],
        maxRetriesPerAgent: 0
      },
      logger
    );

    await expect(orchestrator.invoke(baseRequest)).rejects.toMatchObject({
      code: 'AGENT_ORCHESTRATION_FAILED',
      agent: 'orchestrator'
    });
  });
});
