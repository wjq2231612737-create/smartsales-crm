import { ok } from '@/lib/api/responses'
import { withApiRoute } from '@/lib/api/route'
import { requireSession } from '@/lib/auth/session'
import { AppError } from '@/lib/errors/app-error'
import { uuidSchema } from '@/lib/validation/common'
import { opportunityUpdateSchema } from '@/lib/validation/opportunities'
import { deleteOpportunity, getOpportunity, updateOpportunity } from '@/services/opportunities/opportunity-service'

type Context = { params: Promise<{ id: string }> }
async function id(context: Context) { return uuidSchema.parse((await context.params).id) }
async function readJson(request: Request) { try { return await request.json() } catch { throw new AppError('VALIDATION_ERROR', '请求内容不是有效的 JSON', 400) } }
export const GET = withApiRoute<Context>(async (_request, context, requestId) => ok(await getOpportunity(await requireSession(), await id(context)), requestId))
export const PATCH = withApiRoute<Context>(async (request, context, requestId) => ok(await updateOpportunity(await requireSession(), await id(context), opportunityUpdateSchema.parse(await readJson(request))), requestId))
export const DELETE = withApiRoute<Context>(async (_request, context, requestId) => ok(await deleteOpportunity(await requireSession(), await id(context)), requestId))
