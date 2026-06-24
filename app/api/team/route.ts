import { ok } from '@/lib/api/responses'
import { withApiRoute } from '@/lib/api/route'
import { requireSession } from '@/lib/auth/session'
import { AppError } from '@/lib/errors/app-error'
import { memberCreateSchema } from '@/lib/validation/team'
import { createMember, listMembers } from '@/services/team/team-service'
async function json(request: Request) { try { return await request.json() } catch { throw new AppError('VALIDATION_ERROR', '请求内容不是有效的 JSON', 400) } }
export const GET = withApiRoute(async (_request, _context, requestId) => ok(await listMembers(await requireSession()), requestId))
export const POST = withApiRoute(async (request, _context, requestId) => ok(await createMember(await requireSession(), memberCreateSchema.parse(await json(request))), requestId, {}, 201))
