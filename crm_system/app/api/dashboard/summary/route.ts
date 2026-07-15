import { ok } from '@/lib/api/responses'
import { withApiRoute } from '@/lib/api/route'
import { requireSession } from '@/lib/auth/session'
import { getDashboardSummary } from '@/services/dashboard/dashboard-service'
export const GET = withApiRoute(async (_request, _context, requestId) => ok(await getDashboardSummary(await requireSession()), requestId))
