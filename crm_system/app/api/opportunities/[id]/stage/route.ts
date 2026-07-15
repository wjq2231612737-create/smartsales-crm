import { ok } from '@/lib/api/responses'
import { withApiRoute } from '@/lib/api/route'
import { requireSession } from '@/lib/auth/session'
import { AppError } from '@/lib/errors/app-error'
import { uuidSchema } from '@/lib/validation/common'
import { opportunityStageUpdateSchema } from '@/lib/validation/opportunities'
import { changeStage } from '@/services/opportunities/opportunity-service'

type Context = { params: Promise<{ id: string }> }
async function readJson(request: Request) { try { return await request.json() } catch { throw new AppError('VALIDATION_ERROR', '请求内容不是有效的 JSON', 400) } }
export const PATCH = withApiRoute<Context>(async (request, context, requestId) => {
  const id = uuidSchema.parse((await context.params).id)
  const { stage } = opportunityStageUpdateSchema.parse(await readJson(request))
  return ok(await changeStage(await requireSession(), id, stage), requestId)
})
