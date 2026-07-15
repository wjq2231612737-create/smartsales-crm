import Link from 'next/link'
import { ContactRound, Plus } from 'lucide-react'
import { format } from 'date-fns'
import { zhCN } from 'date-fns/locale'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Customer } from '@/types/domain'

import { CustomerCard } from './customer-card'
import { customerLevelLabels, customerLevelStyles, customerStatusLabels, customerStatusStyles } from './customer-labels'

export function CustomerList({ customers, filtered = false }: { customers: Customer[]; filtered?: boolean }) {
  if (customers.length === 0) {
    return <EmptyState icon={ContactRound} title={filtered ? '没有符合条件的客户' : '暂无客户'} description={filtered ? '调整关键词或筛选条件，查看其他客户记录。' : '新建第一位客户，开始记录联系人、跟进和销售机会。'} action={<Button asChild><Link href={filtered ? '/customers' : '/customers/new'}>{filtered ? null : <Plus className="size-4" />}{filtered ? '清除筛选' : '新建客户'}</Link></Button>} />
  }

  return (
    <>
      <div className="grid gap-3 md:hidden">
        {customers.map((customer) => <CustomerCard key={customer.id} customer={customer} />)}
      </div>
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:block">
        <Table>
          <TableHeader><TableRow><TableHead>客户</TableHead><TableHead>负责人</TableHead><TableHead>状态</TableHead><TableHead>等级</TableHead><TableHead>下次跟进</TableHead><TableHead className="text-right">操作</TableHead></TableRow></TableHeader>
          <TableBody>
            {customers.map((customer) => (
              <TableRow key={customer.id}>
                <TableCell><Link href={`/customers/${customer.id}`} className="font-semibold text-slate-900 hover:text-blue-600">{customer.name}</Link><p className="mt-1 text-xs text-slate-400">{customer.company || customer.email || '资料待完善'}</p></TableCell>
                <TableCell>{customer.owner?.fullName || '当前负责人'}</TableCell>
                <TableCell><Badge className={customerStatusStyles[customer.status]}>{customerStatusLabels[customer.status]}</Badge></TableCell>
                <TableCell><Badge className={customerLevelStyles[customer.level]}>{customerLevelLabels[customer.level]}</Badge></TableCell>
                <TableCell>{customer.nextFollowUpAt ? format(new Date(customer.nextFollowUpAt), 'MM月dd日 HH:mm', { locale: zhCN }) : <span className="text-slate-400">暂无安排</span>}</TableCell>
                <TableCell className="text-right"><Link href={`/customers/${customer.id}`} className="text-sm font-semibold text-blue-600 hover:text-blue-700">查看</Link></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  )
}
