import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import type { CustomerQuery } from '@/lib/validation/customers'
import { cn } from '@/lib/utils'

function pageUrl(query: CustomerQuery, page: number) {
  const params = new URLSearchParams()
  Object.entries({ ...query, page }).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value))
  })
  return `/customers?${params.toString()}`
}

export function CustomerPagination({ query, total }: { query: CustomerQuery; total: number }) {
  const pages = Math.max(1, Math.ceil(total / query.page_size))
  if (pages <= 1) return null

  return (
    <div className="flex flex-col items-center justify-between gap-3 text-sm text-slate-500 sm:flex-row">
      <p>第 {query.page} 页，共 {pages} 页，合计 {total} 位客户</p>
      <div className="flex gap-2">
        {query.page > 1 ? <Link href={pageUrl(query, query.page - 1)} className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}><ChevronLeft className="size-4" />上一页</Link> : null}
        {query.page < pages ? <Link href={pageUrl(query, query.page + 1)} className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}>下一页<ChevronRight className="size-4" /></Link> : null}
      </div>
    </div>
  )
}
