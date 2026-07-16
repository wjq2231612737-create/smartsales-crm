import { ok } from '@/lib/api/responses'
import { withApiRoute } from '@/lib/api/route'
import { requireSession } from '@/lib/auth/session'
import { AppError } from '@/lib/errors/app-error'
import { uuidSchema } from '@/lib/validation/common'
import { taskUpdateSchema } from '@/lib/validation/tasks'
import { deleteTask, updateTask } from '@/services/tasks/task-service'
type Context = { params: Promise<{ id: string }> }
async function json(request: Request) { try { return await request.json() } catch { throw new AppError('VALIDATION_ERROR', '请求内容不是有效的 JSON', 400) } }
export const PATCH = withApiRoute<Context>(async (request, context, requestId) => ok(await updateTask(await requireSession(), uuidSchema.parse((await context.params).id), taskUpdateSchema.parse(await json(request))), requestId))
export const DELETE = withApiRoute<Context>(async (_request, context, requestId) => ok(await deleteTask(await requireSession(), uuidSchema.parse((await context.params).id)), requestId))
