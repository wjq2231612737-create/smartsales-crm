import { z } from 'zod'

import { createRequestId } from '@/lib/api/request-id'
import { fail, ok } from '@/lib/api/responses'
import { AppError } from '@/lib/errors/app-error'
import { mapError } from '@/lib/errors/map-error'

describe('API error mapping', () => {
  it('preserves an application authentication error', () => {
    const mapped = mapError(new AppError('UNAUTHENTICATED', '请先登录', 401), 'request-1')

    expect(mapped.status).toBe(401)
    expect(mapped.body.error).toEqual({
      code: 'UNAUTHENTICATED',
      message: '请先登录',
      request_id: 'request-1',
    })
  })

  it('maps Zod issues to field errors', () => {
    const schema = z.object({ email: z.string().email('邮箱格式不正确') })
    const result = schema.safeParse({ email: 'invalid' })
    if (result.success) throw new Error('Expected validation to fail')

    const mapped = mapError(result.error, 'request-2')

    expect(mapped.status).toBe(400)
    expect(mapped.body.error.code).toBe('VALIDATION_ERROR')
    expect(mapped.body.error.fields).toEqual({ email: '邮箱格式不正确' })
  })

  it('hides unknown exception details', () => {
    const mapped = mapError(new Error('database password leaked'), 'request-3')

    expect(mapped.status).toBe(500)
    expect(mapped.body.error.message).toBe('服务暂时不可用，请稍后重试')
    expect(JSON.stringify(mapped.body)).not.toContain('database password leaked')
  })

  it('returns the success envelope with request metadata', async () => {
    const response = ok({ id: 'customer-1' }, 'request-4', { page: 1, page_size: 20, total: 1 })

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      data: { id: 'customer-1' },
      meta: { request_id: 'request-4', page: 1, page_size: 20, total: 1 },
    })
  })

  it('returns the mapped error envelope and HTTP status', async () => {
    const response = fail(new AppError('FORBIDDEN', '没有操作权限', 403), 'request-5')

    expect(response.status).toBe(403)
    expect(await response.json()).toEqual({
      error: { code: 'FORBIDDEN', message: '没有操作权限', request_id: 'request-5' },
    })
  })

  it('creates UUID request identifiers', () => {
    expect(createRequestId()).toMatch(/^[0-9a-f-]{36}$/)
  })
})

