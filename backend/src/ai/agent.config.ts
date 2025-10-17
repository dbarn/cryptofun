import { env } from '@project/shared';

export interface AgentOrchestratorConfig {
  defaultAgent: string;
  preferredAgents: string[];
  maxRetriesPerAgent: number;
  retryDelayMs: number;
  logRequests: boolean;
  logResponses: boolean;
}

const parseAgentList = (value: string | undefined): string[] => {
  if (!value) {
    return [];
  }

  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
};

const dedupe = (agents: string[]): string[] => {
  const seen = new Set<string>();
  return agents.filter((agent) => {
    if (seen.has(agent)) {
      return false;
    }

    seen.add(agent);
    return true;
  });
};

export const buildAgentOrchestratorConfig = (
  overrides: Partial<AgentOrchestratorConfig> = {}
): AgentOrchestratorConfig => {
  const defaultAgent = overrides.defaultAgent ?? env.AI_AGENT_DEFAULT;
  const rawPreference = overrides.preferredAgents ?? parseAgentList(env.AI_AGENT_PREFERENCE);
  const preferredAgents = dedupe(rawPreference.length > 0 ? rawPreference : [defaultAgent]);

  if (!preferredAgents.includes(defaultAgent)) {
    preferredAgents.unshift(defaultAgent);
  }

  return {
    defaultAgent,
    preferredAgents,
    maxRetriesPerAgent: overrides.maxRetriesPerAgent ?? env.AI_AGENT_MAX_RETRIES,
    retryDelayMs: overrides.retryDelayMs ?? env.AI_AGENT_RETRY_DELAY_MS,
    logRequests: overrides.logRequests ?? env.AI_AGENT_LOG_REQUESTS,
    logResponses: overrides.logResponses ?? env.AI_AGENT_LOG_RESPONSES
  };
};
