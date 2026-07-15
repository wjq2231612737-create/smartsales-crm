'use client'

import { CircleAlert, RefreshCw } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type ErrorStateProps = {
  title?: string
  description?: string
  requestId?: string
  onRetry?: () => void
  className?: string
}

export function ErrorState({
  title = '内容加载失败',
  description = '服务暂时无法响应，请稍后重新加载。',
  requestId,
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <div className={cn('grid min-h-[50vh] place-items-center rounded-2xl border border-dashed border-red-200 bg-white p-6 text-center sm:p-10', className)}>
      <div className="max-w-md">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-red-50 text-red-600">
          <CircleAlert className="size-5" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-lg font-semibold text-slate-950">{title}</h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
        {requestId ? <p className="mt-3 break-all text-xs text-slate-400">请求编号：{requestId}</p> : null}
        {onRetry ? (
          <Button type="button" onClick={onRetry} className="mt-5">
            <RefreshCw className="size-4" />
            重新加载
          </Button>
        ) : null}
      </div>
    </div>
  )
}
