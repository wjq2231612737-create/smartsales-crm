'use client'

import { CircleAlert } from 'lucide-react'

import { Button } from '@/components/ui/button'

export default function CustomersError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="grid min-h-[60vh] place-items-center rounded-2xl border border-dashed border-red-200 bg-white p-8 text-center">
      <div><span className="mx-auto grid size-12 place-items-center rounded-2xl bg-red-50 text-red-600"><CircleAlert className="size-5" /></span><h2 className="mt-4 text-lg font-semibold">客户数据加载失败</h2><p className="mt-2 text-sm text-slate-500">请检查网络连接，或稍后重新加载。</p><Button onClick={reset} className="mt-5">重新加载</Button></div>
    </div>
  )
}
