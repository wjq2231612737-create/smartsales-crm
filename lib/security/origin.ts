import { AppError } from '@/lib/errors/app-error'

const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS'])

function configuredAppOrigin() {
  const value = process.env.NEXT_PUBLIC_APP_URL
  if (!value) return null

  try {
    return new URL(value).origin
  } catch {
    return null
  }
}

export function assertTrustedOrigin(request: Request) {
  if (safeMethods.has(request.method.toUpperCase())) return

  const origin = request.headers.get('origin')
  const allowedOrigin = configuredAppOrigin() ?? new URL(request.url).origin
  if (origin !== allowedOrigin) {
    throw new AppError('FORBIDDEN', '请求来源无法验证', 403)
  }
}
