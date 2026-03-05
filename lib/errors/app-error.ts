export type ErrorCode =
  | 'UNAUTHENTICATED'
  | 'ACCOUNT_DISABLED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'VALIDATION_ERROR'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR'
  | 'AI_UNAVAILABLE'

export class AppError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly status: number,
    public readonly fields?: Record<string, string>,
  ) {
    super(message)
    this.name = 'AppError'
  }
}

export const errors = {
  unauthenticated: () => new AppError('UNAUTHENTICATED', '请先登录', 401),
  accountDisabled: () => new AppError('ACCOUNT_DISABLED', '账户已停用，请联系管理员', 403),
  forbidden: () => new AppError('FORBIDDEN', '没有操作权限', 403),
  notFound: (message = '资源不存在或无权访问') => new AppError('NOT_FOUND', message, 404),
  conflict: (message: string, fields?: Record<string, string>) =>
    new AppError('CONFLICT', message, 409, fields),
  rateLimited: (message = '请求过于频繁，请稍后重试') =>
    new AppError('RATE_LIMITED', message, 429),
  aiUnavailable: (message = 'AI 服务暂时不可用，请稍后重试') =>
    new AppError('AI_UNAVAILABLE', message, 503),
}
