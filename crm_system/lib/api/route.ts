import type { NextRequest } from 'next/server'

import { AppError } from '@/lib/errors/app-error'
import { assertTrustedOrigin } from '@/lib/security/origin'
import { fail } from './responses'
import { createRequestId } from './request-id'

type ApiHandler<TContext> = (request: NextRequest, context: TContext, requestId: string) => Promise<Response>

export function withApiRoute<TContext = { params: Promise<unknown> }>(handler: ApiHandler<TContext>) {
  return async (request: NextRequest, context: TContext) => {
    const requestId = createRequestId()
    try {
      assertTrustedOrigin(request)
      return await handler(request, context, requestId)
    } catch (error) {
      const safeCode = error instanceof AppError ? error.code : 'INTERNAL_ERROR'
      console.error('api_request_failed', {
        request_id: requestId,
        method: request.method,
        path: request.nextUrl.pathname,
        code: safeCode,
      })
      return fail(error, requestId)
    }
  }
}
