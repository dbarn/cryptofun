import { describe, expect, it } from 'vitest';
import type { AgentRequest } from '@project/shared';
import { MockAgent } from '../../../src/ai/providers/mock-agent';

const createRequest = (messages: AgentRequest['messages']): AgentRequest => ({
  messages
});

describe('MockAgent', () => {
  it('echoes the latest user message by default', async () => {
    const agent = new MockAgent({ name: 'mock' });

    const response = await agent.invoke(
      createRequest([
        { role: 'system', content: 'System prompt' },
        { role: 'user', content: 'Hello mock agent' }
      ])
    );

    expect(response.agent).toBe('mock');
    expect(response.message.content).toContain('Hello mock agent');
  });

  it('returns a static response when configured', async () => {
    const agent = new MockAgent({
      name: 'static-mock',
      behavior: 'static',
      staticResponse: 'Static reply'
    });

    const response = await agent.invoke(createRequest([{ role: 'user', content: 'ignored' }]));

    expect(response.message.content).toBe('Static reply');
  });

  it('reports availability and supports explicit targeting', () => {
    const agent = new MockAgent();
    expect(agent.isAvailable()).toBe(true);

    const baseRequest = createRequest([{ role: 'user', content: 'hello' }]);
    expect(agent.supports(baseRequest)).toBe(true);

    const targetedRequest: AgentRequest = { agent: agent.name, messages: baseRequest.messages };
    expect(agent.supports(targetedRequest)).toBe(true);

    const otherTarget: AgentRequest = { agent: 'other', messages: baseRequest.messages };
    expect(agent.supports(otherTarget)).toBe(false);
  });
});
