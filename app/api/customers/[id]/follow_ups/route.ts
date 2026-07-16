import { ok } from '@/lib/api/responses'
import { withApiRoute } from '@/lib/api/route'
import { requireSession } from '@/lib/auth/session'
import { AppError } from '@/lib/errors/app-error'
import { uuidSchema } from '@/lib/validation/common'
import { followUpCreateSchema } from '@/lib/validation/follow-ups'
import { createFollowUp, listFollowUps } from '@/services/customers/follow-up-service'

type Context = { params: Promise<{ id: string }> }

async function readJson(request: Request) {
  try { return await request.json() } catch { throw new AppError('VALIDATION_ERROR', '请求内容不是有效的 JSON', 400) }
}

export const GET = withApiRoute<Context>(async (_request, context, requestId) => {
  const session = await requireSession()
  const customerId = uuidSchema.parse((await context.params).id)
  return ok(await listFollowUps(session, customerId), requestId)
})

export const POST = withApiRoute<Context>(async (request, context, requestId) => {
  const session = await requireSession()
  const customerId = uuidSchema.parse((await context.params).id)
  const input = followUpCreateSchema.parse(await readJson(request))
  return ok(await createFollowUp(session, customerId, input), requestId, {}, 201)
})
