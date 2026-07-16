import type { NextRequest } from 'next/server'

import { ok } from '@/lib/api/responses'
import { withApiRoute } from '@/lib/api/route'
import { requireSession } from '@/lib/auth/session'
import { AppError } from '@/lib/errors/app-error'
import { aiCustomerRequestSchema } from '@/lib/validation/ai'
import type { AuthContext } from '@/types/domain'

import { generateCustomerAi } from './generate'
import type { AiGenerationType } from './types'

type AiRouteGenerator = (input: {
  context: AuthContext
  customerId: string
  type: AiGenerationType
}) => Promise<unknown>

type AiRouteDependencies = {
  authenticate?: () => Promise<AuthContext>
  generate?: AiRouteGenerator
}

async function readJson(request: Request) {
  try {
    return await request.json()
  } catch {
    throw new AppError('VALIDATION_ERROR', '请求内容不是有效的 JSON', 400)
  }
}

async function defaultGenerate(input: Parameters<AiRouteGenerator>[0]) {
  return input.type === 'customer_summary'
    ? generateCustomerAi({ ...input, type: 'customer_summary' })
    : generateCustomerAi({ ...input, type: 'follow_up_suggestion' })
}

export function createAiPostRoute(
  type: AiGenerationType,
  dependencies: AiRouteDependencies = {},
) {
  const authenticate = dependencies.authenticate ?? requireSession
  const generate = dependencies.generate ?? defaultGenerate

  return withApiRoute(async (request: NextRequest, _context, requestId) => {
    const context = await authenticate()
    const { customer_id: customerId } = aiCustomerRequestSchema.parse(await readJson(request))
    const result = await generate({ context, customerId, type })
    return ok(result, requestId)
  })
}
