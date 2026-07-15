import { ok } from '@/lib/api/responses'
import { withApiRoute } from '@/lib/api/route'
import { requireSession } from '@/lib/auth/session'
import { AppError } from '@/lib/errors/app-error'
import { contactUpdateSchema } from '@/lib/validation/contacts'
import { uuidSchema } from '@/lib/validation/common'
import { deleteContact, updateContact } from '@/services/customers/contact-service'

type Context = { params: Promise<{ id: string }> }

async function readJson(request: Request) {
  try { return await request.json() } catch { throw new AppError('VALIDATION_ERROR', '请求内容不是有效的 JSON', 400) }
}

export const PATCH = withApiRoute<Context>(async (request, context, requestId) => {
  const session = await requireSession()
  const id = uuidSchema.parse((await context.params).id)
  return ok(await updateContact(session, id, contactUpdateSchema.parse(await readJson(request))), requestId)
})

export const DELETE = withApiRoute<Context>(async (_request, context, requestId) => {
  const session = await requireSession()
  const id = uuidSchema.parse((await context.params).id)
  return ok(await deleteContact(session, id), requestId)
})
