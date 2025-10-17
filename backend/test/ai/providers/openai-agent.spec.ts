import { describe, expect, it, vi } from 'vitest';
import type OpenAI from 'openai';
import type { AgentRequest, LoggerInstance } from '@project/shared';
import { OpenAiAgent } from '../../../src/ai/providers/openai-agent';
import { AgentError } from '../../../src/ai/agent-error';

const baseRequest: AgentRequest = {
  messages: [
    {
      role: 'user',
      content: 'Hello'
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

describe('OpenAiAgent', () => {
  it('reports itself as unavailable when no API key or client is provided', async () => {
    const agent = new OpenAiAgent({ model: 'gpt-4o-mini' }, { logger: createTestLogger() });

    expect(agent.isAvailable()).toBe(false);
    expect(agent.supports(baseRequest)).toBe(false);
    await expect(agent.invoke(baseRequest)).rejects.toBeInstanceOf(AgentError);
  });

  it('maps successful completions into AgentResponse objects', async () => {
    const completion = {
      id: 'cmpl-123',
      created: Math.floor(Date.now() / 1000),
      choices: [
        {
          message: {
            content: 'Hi there!'
          }
        }
      ],
      usage: {
        prompt_tokens: 5,
        completion_tokens: 7,
        total_tokens: 12
      }
    };

    const createMock = vi.fn().mockResolvedValue(completion);
    const client = {
      chat: {
        completions: {
          create: createMock
        }
      }
    } as unknown as OpenAI;

    const agent = new OpenAiAgent(
      { model: 'gpt-4o-mini' },
      { client, logger: createTestLogger() }
    );

    const response = await agent.invoke(baseRequest, { requestId: 'req-123' });

    expect(response.agent).toBe('openai');
    expect(response.message.content).toBe('Hi there!');
    expect(response.usage).toEqual({
      promptTokens: 5,
      completionTokens: 7,
      totalTokens: 12
    });
    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({ model: 'gpt-4o-mini' }),
      expect.objectContaining({ signal: undefined })
    );
  });

  it('wraps errors from the SDK as AgentError instances', async () => {
    const createMock = vi.fn().mockRejectedValue(
      Object.assign(new Error('Rate limited'), { status: 429 })
    );
    const client = {
      chat: {
        completions: {
          create: createMock
        }
      }
    } as unknown as OpenAI;

    const agent = new OpenAiAgent(
      { model: 'gpt-4o-mini' },
      { client, logger: createTestLogger() }
    );

    await expect(agent.invoke(baseRequest)).rejects.toMatchObject({
      agent: 'openai',
      code: 'OPENAI_INVOCATION_FAILED'
    });
  });
});
