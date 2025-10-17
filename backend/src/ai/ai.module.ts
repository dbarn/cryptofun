import { Module } from '@nestjs/common';
import { createLogger, env } from '@project/shared';
import { AgentOrchestratorService } from './agent-orchestrator.service';
import { buildAgentOrchestratorConfig, AgentOrchestratorConfig } from './agent.config';
import { AI_AGENT_CONFIG, AI_AGENT_REGISTRY } from './ai.constants';
import { OpenAiAgent } from './providers/openai-agent';
import { MockAgent } from './providers/mock-agent';
import type { AiAgent } from './ai-agent.interface';

@Module({
  providers: [
    {
      provide: AI_AGENT_CONFIG,
      useFactory: (): AgentOrchestratorConfig => buildAgentOrchestratorConfig()
    },
    {
      provide: AI_AGENT_REGISTRY,
      useFactory: (): AiAgent[] => {
        const logger = createLogger('AiAgents');
        const agents: AiAgent[] = [];

        agents.push(
          new MockAgent({
            logger: logger.child('MockAgent')
          })
        );

        agents.push(
          new OpenAiAgent(
            {
              apiKey: env.OPENAI_API_KEY,
              baseUrl: env.OPENAI_API_BASE_URL,
              model: env.OPENAI_MODEL,
              name: 'openai'
            },
            {
              logger: logger.child('OpenAiAgent')
            }
          )
        );

        return agents;
      }
    },
    {
      provide: AgentOrchestratorService,
      useFactory: (agents: AiAgent[], config: AgentOrchestratorConfig) =>
        new AgentOrchestratorService(agents, config, createLogger('AgentOrchestratorService')),
      inject: [AI_AGENT_REGISTRY, AI_AGENT_CONFIG]
    }
  ],
  exports: [AgentOrchestratorService]
})
export class AiModule {}
