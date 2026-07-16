import { NextResponse } from 'next/server'

import { mapError } from '@/lib/errors/map-error'

type ResponseMeta = {
  page?: number
  page_size?: number
  total?: number
  [key: string]: unknown
}

export function ok<T>(data: T, requestId: string, meta: ResponseMeta = {}, status = 200) {
  return NextResponse.json(
    {
      data,
      meta: {
        request_id: requestId,
        ...meta,
      },
    },
    { status, headers: { 'x-request-id': requestId } },
  )
}

export function fail(error: unknown, requestId: string) {
  const mapped = mapError(error, requestId)
  return NextResponse.json(mapped.body, {
    status: mapped.status,
    headers: { 'x-request-id': requestId },
  })
}

