import type { z } from 'zod'

import type {
  CustomerLevel,
  CustomerStatus,
  FollowUpType,
  OpportunityStage,
  TaskPriority,
  TaskStatus,
  AuthContext,
} from '@/types/domain'

export type AiGenerationType = 'customer_summary' | 'follow_up_suggestion'
export type AiRequestStatus = 'succeeded' | 'failed'

export type AiCustomerContext = {
  customer: {
    name: string
    company: string | null
    source: string | null
    level: CustomerLevel
    status: CustomerStatus
    notes: string | null
  }
  recentFollowUps: Array<{
    followUpType: FollowUpType
    occurredAt: string
    content: string
    result: string | null
    nextAction: string | null
    nextFollowUpAt: string | null
  }>
  openOpportunities: Array<{
    name: string
    stage: OpportunityStage
    amount: number
    probability: number
    expectedCloseDate: string | null
    notes: string | null
  }>
  incompleteTasks: Array<{
    title: string
    description: string | null
    dueAt: string | null
    priority: TaskPriority
    status: TaskStatus
  }>
}

export type AiGenerationRecord = {
  customerId: string
  type: AiGenerationType
  model: string
  promptVersion: string
  output: unknown
  inputTokens?: number
  outputTokens?: number
  durationMs: number
}

export interface AiRepository {
  loadAuthorizedData(context: AuthContext, customerId: string): Promise<import('./context').AiSourceData | null>
  reserveRequest(
    context: AuthContext,
    customerId: string,
    type: AiGenerationType,
  ): Promise<string>
  completeRequest(
    context: AuthContext,
    requestId: string,
    status: AiRequestStatus,
    errorCode?: string,
  ): Promise<void>
  saveGeneration(context: AuthContext, record: AiGenerationRecord): Promise<void>
}

export type StructuredGenerationRequest<T = unknown> = {
  type: AiGenerationType
  schemaName: string
  schema: z.ZodType<T>
  systemPrompt: string
  userPrompt: string
  signal: AbortSignal
}

export type StructuredGenerationResponse = {
  output: unknown
  model: string
  inputTokens?: number
  outputTokens?: number
}

export interface StructuredAiClient {
  generate<T>(request: StructuredGenerationRequest<T>): Promise<StructuredGenerationResponse>
}
