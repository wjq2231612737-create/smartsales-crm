import { AppError, errors } from '@/lib/errors/app-error'
import type { AuthContext } from '@/types/domain'

import { SupabaseAiRepository } from './context'
import type { AiGenerationType, AiRepository } from './types'
import { createServerClient } from '@/lib/supabase/server'

function databaseMessage(error: unknown) {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    return String(error.message)
  }
  return ''
}

export async function assertAiRateLimit(
  context: AuthContext,
  customerId: string,
  generationType: AiGenerationType,
  repository?: AiRepository,
) {
  const source = repository ?? new SupabaseAiRepository(await createServerClient())
  try {
    return await source.reserveRequest(context, customerId, generationType)
  } catch (error) {
    if (error instanceof AppError) throw error
    const message = databaseMessage(error)
    if (message.includes('AI_HOURLY_LIMIT')) {
      throw errors.rateLimited('每位用户每小时最多生成十次 AI 内容，请稍后再试')
    }
    if (message.includes('AI_CUSTOMER_COOLDOWN')) {
      throw errors.rateLimited('同一客户的同类 AI 内容需要间隔三十秒生成')
    }
    if (message.includes('RESOURCE_NOT_FOUND')) throw errors.notFound()
    throw error
  }
}
