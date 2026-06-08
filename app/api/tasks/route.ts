import { ok } from '@/lib/api/responses'
import { withApiRoute } from '@/lib/api/route'
import { requireSession } from '@/lib/auth/session'
import { AppError } from '@/lib/errors/app-error'
import { taskCreateSchema, taskQuerySchema } from '@/lib/validation/tasks'
import { createTask, listTasks } from '@/services/tasks/task-service'
async function json(request: Request) { try { return await request.json() } catch { throw new AppError('VALIDATION_ERROR', '请求内容不是有效的 JSON', 400) } }
export const GET = withApiRoute(async (request, _context, requestId) => { const result = await listTasks(await requireSession(), taskQuerySchema.parse(Object.fromEntries(request.nextUrl.searchParams))); return ok(result.items, requestId, result.meta) })
export const POST = withApiRoute(async (request, _context, requestId) => ok(await createTask(await requireSession(), taskCreateSchema.parse(await json(request))), requestId, {}, 201))
