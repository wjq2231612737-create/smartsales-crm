import { ok } from '@/lib/api/responses'
import { withApiRoute } from '@/lib/api/route'
import { requireSession } from '@/lib/auth/session'
import { AppError } from '@/lib/errors/app-error'
import { uuidSchema } from '@/lib/validation/common'
import { customerUpdateSchema } from '@/lib/validation/customers'
import {
  getCustomer,
  softDeleteCustomer,
  updateCustomer,
} from '@/services/customers/customer-service'

type CustomerRouteContext = { params: Promise<{ id: string }> }

async function customerId(context: CustomerRouteContext) {
  return uuidSchema.parse((await context.params).id)
}

async function readJson(request: Request) {
  try {
    return await request.json()
  } catch {
    throw new AppError('VALIDATION_ERROR', '请求内容不是有效的 JSON', 400)
  }
}

export const GET = withApiRoute<CustomerRouteContext>(async (_request, context, requestId) => {
  const session = await requireSession()
  const customer = await getCustomer(session, await customerId(context))
  return ok(customer, requestId)
})

export const PATCH = withApiRoute<CustomerRouteContext>(async (request, context, requestId) => {
  const session = await requireSession()
  const input = customerUpdateSchema.parse(await readJson(request))
  const customer = await updateCustomer(session, await customerId(context), input)
  return ok(customer, requestId)
})

export const DELETE = withApiRoute<CustomerRouteContext>(async (_request, context, requestId) => {
  const session = await requireSession()
  const result = await softDeleteCustomer(session, await customerId(context))
  return ok(result, requestId)
})
