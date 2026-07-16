'use client'

import { ErrorState } from '@/components/ui/error-state'

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <ErrorState
      title="业务页面加载失败"
      description="当前页面的数据没有完成加载，请稍后重试。"
      requestId={error.digest}
      onRetry={reset}
    />
  )
}
