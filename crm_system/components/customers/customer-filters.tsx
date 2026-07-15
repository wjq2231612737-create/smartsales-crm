import Link from 'next/link'
import { Search, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { CustomerQuery } from '@/lib/validation/customers'

import { customerLevelLabels, customerStatusLabels } from './customer-labels'

export function CustomerFilters({ query }: { query: Partial<CustomerQuery> }) {
  const activeLabels = [
    query.status ? `状态：${customerStatusLabels[query.status]}` : null,
    query.level ? `等级：${customerLevelLabels[query.level]}` : null,
    query.source ? `来源：${query.source}` : null,
  ].filter(Boolean) as string[]

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <form action="/customers" className="grid gap-3 lg:grid-cols-[minmax(260px,1fr)_160px_140px_160px_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <Input type="search" role="searchbox" aria-label="搜索客户" name="q" defaultValue={query.q} placeholder="搜索客户、公司、邮箱或电话" className="pl-10" />
        </div>
        <select name="status" aria-label="客户状态" defaultValue={query.status ?? ''} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-3 focus:ring-blue-100">
          <option value="">全部状态</option>
          {Object.entries(customerStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <select name="level" aria-label="客户等级" defaultValue={query.level ?? ''} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-3 focus:ring-blue-100">
          <option value="">全部等级</option>
          {Object.entries(customerLevelLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <Input name="source" aria-label="客户来源" defaultValue={query.source} placeholder="客户来源" />
        <Button type="submit">应用筛选</Button>
      </form>
      {activeLabels.length > 0 || query.q ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          {query.q ? <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">搜索：{query.q}</span> : null}
          {activeLabels.map((label) => <span key={label} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">{label}</span>)}
          <Link href="/customers" className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"><X className="size-3.5" />清除筛选</Link>
        </div>
      ) : null}
    </div>
  )
}
