'use client'

import { ErrorState } from '@/components/ui/error-state'

export default function CustomersError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorState title="客户数据加载失败" description="请检查网络连接，或稍后重新加载。" requestId={error.digest} onRetry={reset} />
}
