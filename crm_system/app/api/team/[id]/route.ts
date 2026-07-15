import { ok } from '@/lib/api/responses'
import { withApiRoute } from '@/lib/api/route'
import { requireSession } from '@/lib/auth/session'
import { AppError } from '@/lib/errors/app-error'
import { uuidSchema } from '@/lib/validation/common'
import { memberUpdateSchema } from '@/lib/validation/team'
import { updateMember } from '@/services/team/team-service'
type Context = { params: Promise<{ id: string }> }
async function json(request: Request) { try { return await request.json() } catch { throw new AppError('VALIDATION_ERROR', '请求内容不是有效的 JSON', 400) } }
export const PATCH = withApiRoute<Context>(async (request, context, requestId) => ok(await updateMember(await requireSession(), uuidSchema.parse((await context.params).id), memberUpdateSchema.parse(await json(request))), requestId))
