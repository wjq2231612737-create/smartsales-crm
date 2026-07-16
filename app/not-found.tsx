import Link from 'next/link'
import { SearchX } from 'lucide-react'

import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-5 py-10">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-blue-50 text-blue-600">
          <SearchX className="size-6" aria-hidden="true" />
        </span>
        <p className="mt-6 text-sm font-semibold text-blue-600">404</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">页面未找到</h1>
        <p className="mt-3 text-sm leading-7 text-slate-500">
          该页面不存在，或者你无权访问此资源。请返回工作台继续处理业务。
        </p>
        <Button asChild className="mt-7"><Link href="/dashboard">返回工作台</Link></Button>
      </div>
    </main>
  )
}
