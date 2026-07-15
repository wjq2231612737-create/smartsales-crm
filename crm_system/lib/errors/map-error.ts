import { ZodError } from 'zod'

import { AppError, type ErrorCode } from './app-error'

export type ErrorEnvelope = {
  error: {
    code: ErrorCode
    message: string
    fields?: Record<string, string>
    request_id: string
  }
}

export type MappedError = {
  status: number
  body: ErrorEnvelope
}

type DatabaseErrorShape = {
  code?: unknown
  message?: unknown
}

function isDatabaseError(error: unknown): error is DatabaseErrorShape {
  return typeof error === 'object' && error !== null && 'code' in error
}

function mapZodError(error: ZodError, requestId: string): MappedError {
  const fields: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join('.') : '_form'
    fields[key] ??= issue.message
  }

  return {
    status: 400,
    body: {
      error: {
        code: 'VALIDATION_ERROR',
        message: '提交内容有误',
        fields,
        request_id: requestId,
      },
    },
  }
}

export function mapError(error: unknown, requestId: string): MappedError {
  if (error instanceof AppError) {
    return {
      status: error.status,
      body: {
        error: {
          code: error.code,
          message: error.message,
          ...(error.fields ? { fields: error.fields } : {}),
          request_id: requestId,
        },
      },
    }
  }

  if (error instanceof ZodError) return mapZodError(error, requestId)

  if (isDatabaseError(error)) {
    if (error.code === '23505') {
      return mapError(new AppError('CONFLICT', '数据已存在，请检查后重试', 409), requestId)
    }
    if (error.code === 'PGRST116') {
      return mapError(new AppError('NOT_FOUND', '资源不存在或无权访问', 404), requestId)
    }
  }

  return {
    status: 500,
    body: {
      error: {
        code: 'INTERNAL_ERROR',
        message: '服务暂时不可用，请稍后重试',
        request_id: requestId,
      },
    },
  }
}

