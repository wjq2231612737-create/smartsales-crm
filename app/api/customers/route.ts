import { AppError } from '@/lib/errors/app-error'
import { ok } from '@/lib/api/responses'
import { withApiRoute } from '@/lib/api/route'
import { requireSession } from '@/lib/auth/session'
import { customerCreateSchema, customerQuerySchema } from '@/lib/validation/customers'
import { createCustomer, listCustomers } from '@/services/customers/customer-service'

async function readJson(request: Request) {
  try {
    return await request.json()
  } catch {
    throw new AppError('VALIDATION_ERROR', '请求内容不是有效的 JSON', 400)
  }
}

export const GET = withApiRoute(async (request, _context, requestId) => {
  const session = await requireSession()
  const query = customerQuerySchema.parse(Object.fromEntries(request.nextUrl.searchParams))
  const result = await listCustomers(session, query)
  return ok(result.items, requestId, result.meta)
})

export const POST = withApiRoute(async (request, _context, requestId) => {
  const session = await requireSession()
  const allowValue = request.nextUrl.searchParams.get('allow_duplicate_email')
  if (allowValue !== null && allowValue !== 'true') {
    throw new AppError('VALIDATION_ERROR', '重复邮箱确认参数无效', 400, {
      allow_duplicate_email: '仅支持 true',
    })
  }
  const input = customerCreateSchema.parse(await readJson(request))
  const created = await createCustomer(session, input, allowValue === 'true')
  return ok(created, requestId, {}, 201)
})
