'use client'

import { ErrorState } from '@/components/ui/error-state'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="zh-CN">
      <body className="m-0 bg-slate-50 p-5 font-sans text-slate-950">
        <main className="mx-auto grid min-h-[calc(100vh-2.5rem)] max-w-4xl place-items-center">
          <ErrorState
            className="w-full"
            title="系统暂时无法响应"
            description="本次请求没有完成。你可以重新加载，若问题持续出现，请将请求编号提供给管理员。"
            requestId={error.digest}
            onRetry={reset}
          />
        </main>
      </body>
    </html>
  )
}
