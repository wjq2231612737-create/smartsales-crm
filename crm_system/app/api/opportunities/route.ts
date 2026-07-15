import { ok } from '@/lib/api/responses'
import { withApiRoute } from '@/lib/api/route'
import { requireSession } from '@/lib/auth/session'
import { AppError } from '@/lib/errors/app-error'
import { opportunityCreateSchema } from '@/lib/validation/opportunities'
import { createOpportunity, listOpportunities } from '@/services/opportunities/opportunity-service'

async function readJson(request: Request) { try { return await request.json() } catch { throw new AppError('VALIDATION_ERROR', '请求内容不是有效的 JSON', 400) } }
export const GET = withApiRoute(async (_request, _context, requestId) => ok(await listOpportunities(await requireSession()), requestId))
export const POST = withApiRoute(async (request, _context, requestId) => ok(await createOpportunity(await requireSession(), opportunityCreateSchema.parse(await readJson(request))), requestId, {}, 201))
