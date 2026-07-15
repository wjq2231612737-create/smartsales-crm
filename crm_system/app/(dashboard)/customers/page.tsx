import Link from 'next/link'
import { Plus } from 'lucide-react'

import { CustomerFilters } from '@/components/customers/customer-filters'
import { CustomerList } from '@/components/customers/customer-list'
import { CustomerPagination } from '@/components/customers/customer-pagination'
import { Button } from '@/components/ui/button'
import { requireSession } from '@/lib/auth/session'
import { customerQuerySchema } from '@/lib/validation/customers'
import { listCustomers } from '@/services/customers/customer-service'

type SearchParams = Record<string, string | string[] | undefined>

function normalizedParams(params: SearchParams) {
  return Object.fromEntries(
    Object.entries(params).flatMap(([key, value]) => {
      const first = Array.isArray(value) ? value[0] : value
      return first === undefined || first === '' ? [] : [[key, first]]
    }),
  )
}

export default async function CustomersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const context = await requireSession()
  const parsed = customerQuerySchema.safeParse(normalizedParams(await searchParams))
  const query = parsed.success ? parsed.data : customerQuerySchema.parse({})
  const result = await listCustomers(context, query)

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-sm font-semibold text-blue-600">客户资产</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950">客户管理</h1><p className="mt-2 text-slate-500">查找客户、安排跟进，并维护完整的销售上下文。</p></div>
        <Button asChild><Link href="/customers/new"><Plus className="size-4" />新建客户</Link></Button>
      </div>
      <CustomerFilters query={query} />
      <CustomerList customers={result.items} filtered={Boolean(query.q || query.status || query.level || query.source || query.owner_id)} />
      <CustomerPagination query={query} total={result.meta.total} />
    </div>
  )
}
