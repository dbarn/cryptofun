import { z } from 'zod';

export const AgentRoleSchema = z.enum(['system', 'user', 'assistant', 'tool']);
export type AgentRole = z.infer<typeof AgentRoleSchema>;

export const AgentMessageSchema = z.object({
  role: AgentRoleSchema,
  content: z.string().min(1),
  name: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).optional()
});
export type AgentMessage = z.infer<typeof AgentMessageSchema>;

export const AgentRequestSchema = z.object({
  id: z.string().optional(),
  agent: z.string().optional(),
  messages: z.array(AgentMessageSchema).min(1),
  context: z.record(z.string(), z.unknown()).optional(),
  tags: z.array(z.string()).optional(),
  temperature: z.number().min(0).max(2).optional(),
  maxTokens: z.number().int().positive().optional(),
  metadata: z.record(z.string(), z.unknown()).optional()
});
export type AgentRequest = z.infer<typeof AgentRequestSchema>;

export const AgentUsageSchema = z.object({
  promptTokens: z.number().int().nonnegative(),
  completionTokens: z.number().int().nonnegative(),
  totalTokens: z.number().int().nonnegative()
});
export type AgentUsage = z.infer<typeof AgentUsageSchema>;

export const AgentResponseSchema = z.object({
  id: z.string().min(1),
  agent: z.string().min(1),
  createdAt: z.coerce.date(),
  message: AgentMessageSchema,
  usage: AgentUsageSchema.optional(),
  raw: z.unknown().optional()
});
export type AgentResponse = z.infer<typeof AgentResponseSchema>;

export const AgentErrorPayloadSchema = z.object({
  agent: z.string().min(1),
  code: z.string().min(1),
  message: z.string().min(1),
  retryable: z.boolean().default(false),
  statusCode: z.number().optional(),
  details: z.record(z.string(), z.unknown()).optional()
});
export type AgentErrorPayload = z.infer<typeof AgentErrorPayloadSchema>;
