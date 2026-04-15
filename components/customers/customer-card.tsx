import Link from 'next/link'
import { Building2, CalendarClock, UserRound } from 'lucide-react'
import { format } from 'date-fns'
import { zhCN } from 'date-fns/locale'

import { Badge } from '@/components/ui/badge'
import type { Customer } from '@/types/domain'

import {
  customerLevelLabels,
  customerLevelStyles,
  customerStatusLabels,
  customerStatusStyles,
} from './customer-labels'

export function CustomerCard({ customer }: { customer: Customer }) {
  return (
    <Link href={`/customers/${customer.id}`} className="block rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-200 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-slate-950">{customer.name}</h3>
          <p className="mt-1 flex items-center gap-1.5 truncate text-sm text-slate-500"><Building2 className="size-3.5" />{customer.company || '未填写公司'}</p>
        </div>
        <div className="flex shrink-0 gap-1.5">
          <Badge className={customerStatusStyles[customer.status]}>{customerStatusLabels[customer.status]}</Badge>
          <Badge className={customerLevelStyles[customer.level]}>{customerLevelLabels[customer.level]}</Badge>
        </div>
      </div>
      <div className="mt-4 grid gap-2 text-xs text-slate-500 sm:grid-cols-2">
        <span className="flex items-center gap-1.5"><UserRound className="size-3.5" />{customer.owner?.fullName || '当前负责人'}</span>
        <span className="flex items-center gap-1.5"><CalendarClock className="size-3.5" />{customer.nextFollowUpAt ? format(new Date(customer.nextFollowUpAt), 'MM月dd日 HH:mm', { locale: zhCN }) : '暂无下次跟进'}</span>
      </div>
    </Link>
  )
}
