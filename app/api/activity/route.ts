import { ok } from '@/lib/api/responses'
import { withApiRoute } from '@/lib/api/route'
import { requireSession } from '@/lib/auth/session'
import { listActivity } from '@/services/activity/activity-service'
export const GET = withApiRoute(async (request, _context, requestId) => { const params = request.nextUrl.searchParams; const result = await listActivity(await requireSession(), { entity_type: params.get('entity_type') ?? undefined, action: params.get('action') ?? undefined, page: Number(params.get('page') ?? 1), page_size: Number(params.get('page_size') ?? 50) }); return ok(result.items, requestId, result.meta) })
