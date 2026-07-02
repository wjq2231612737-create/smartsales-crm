import 'server-only'

import type { z } from 'zod'

import { AppError, errors } from '@/lib/errors/app-error'
import { createServerClient } from '@/lib/supabase/server'
import {
  customerSummarySchema,
  followUpSuggestionSchema,
  type CustomerSummary,
  type FollowUpSuggestion,
} from '@/lib/validation/ai'
import type { AuthContext } from '@/types/domain'

import { createOpenAiClient } from './client'
import { buildCustomerAiContext, SupabaseAiRepository } from './context'
import { AI_PROMPTS, buildAiUserPrompt } from './prompts'
import { assertAiRateLimit } from './rate-limit'
import type {
  AiGenerationType,
  AiRepository,
  StructuredAiClient,
} from './types'

export type {
  StructuredAiClient,
  StructuredGenerationRequest,
  StructuredGenerationResponse,
} from './types'

export const AI_TIMEOUT_MS = 20_000

type GenerateStructuredInput<T> = {
  type: AiGenerationType
  input: unknown
  schema: z.ZodType<T>
  client?: StructuredAiClient
  timeoutMs?: number
}

function isAbortError(error: unknown) {
  return (
    (error instanceof DOMException && error.name === 'AbortError') ||
    (typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError')
  )
}

export async function generateStructuredResult<T>({
  type,
  input,
  schema,
  client = createOpenAiClient(),
  timeoutMs = AI_TIMEOUT_MS,
}: GenerateStructuredInput<T>) {
  const prompt = AI_PROMPTS[type]
  const userPrompt = buildAiUserPrompt(type, input)
  const startedAt = Date.now()

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const signal = AbortSignal.timeout(timeoutMs)
    try {
      const response = await client.generate({
        type,
        schemaName: prompt.schemaName,
        schema,
        systemPrompt:
          attempt === 0
            ? prompt.systemPrompt
            : `${prompt.systemPrompt}\n上一次输出未通过结构校验。请完整返回所有字段，并严格遵守字段类型和长度限制。`,
        userPrompt,
        signal,
      })
      const parsed = schema.safeParse(response.output)
      if (parsed.success) {
        return {
          data: parsed.data,
          model: response.model,
          promptVersion: prompt.version,
          inputTokens: response.inputTokens,
          outputTokens: response.outputTokens,
          durationMs: Date.now() - startedAt,
        }
      }
      if (attempt === 1) {
        throw errors.aiUnavailable('AI 返回内容未通过校验，请稍后重试')
      }
    } catch (error) {
      if (error instanceof AppError) throw error
      if (isAbortError(error) || signal.aborted) {
        throw errors.aiUnavailable('AI 生成超时，请稍后重试')
      }
      throw errors.aiUnavailable('AI 服务暂时不可用，请稍后重试')
    }
  }

  throw errors.aiUnavailable()
}

type GenerateCustomerAiInput = {
  context: AuthContext
  customerId: string
  type: AiGenerationType
  repository?: AiRepository
  client?: StructuredAiClient
}

function errorCode(error: unknown) {
  return error instanceof AppError ? error.code : 'INTERNAL_ERROR'
}

export function generateCustomerAi(
  input: GenerateCustomerAiInput & { type: 'customer_summary' },
): Promise<CustomerSummary>
export function generateCustomerAi(
  input: GenerateCustomerAiInput & { type: 'follow_up_suggestion' },
): Promise<FollowUpSuggestion>
export async function generateCustomerAi({
  context,
  customerId,
  type,
  repository,
  client,
}: GenerateCustomerAiInput): Promise<CustomerSummary | FollowUpSuggestion> {
  const aiClient = client ?? createOpenAiClient()
  const source = repository ?? new SupabaseAiRepository(await createServerClient())
  const customerContext = await buildCustomerAiContext(context, customerId, source)
  const requestId = await assertAiRateLimit(context, customerId, type, source)

  try {
    const generated = type === 'customer_summary'
      ? await generateStructuredResult({
          type,
          input: customerContext,
          schema: customerSummarySchema,
          client: aiClient,
        })
      : await generateStructuredResult({
          type,
          input: customerContext,
          schema: followUpSuggestionSchema,
          client: aiClient,
        })
    await source.saveGeneration(context, {
      customerId,
      type,
      model: generated.model,
      promptVersion: generated.promptVersion,
      output: generated.data,
      inputTokens: generated.inputTokens,
      outputTokens: generated.outputTokens,
      durationMs: generated.durationMs,
    })
    await source.completeRequest(context, requestId, 'succeeded')
    return generated.data
  } catch (error) {
    try {
      await source.completeRequest(context, requestId, 'failed', errorCode(error))
    } catch {
      console.error('ai_request_completion_failed', { request_id: requestId })
    }
    throw error
  }
}
