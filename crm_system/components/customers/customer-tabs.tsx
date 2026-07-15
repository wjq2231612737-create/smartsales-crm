import Link from 'next/link'
import { Bot, BriefcaseBusiness, ContactRound, LayoutList, ListTodo, MessageSquareText } from 'lucide-react'

import { cn } from '@/lib/utils'

export type CustomerTab = 'overview' | 'contacts' | 'follow-ups' | 'opportunities' | 'tasks' | 'ai'

const tabs = [
  { value: 'overview', label: '概览', icon: LayoutList },
  { value: 'contacts', label: '联系人', icon: ContactRound },
  { value: 'follow-ups', label: '跟进记录', icon: MessageSquareText },
  { value: 'opportunities', label: '销售商机', icon: BriefcaseBusiness },
  { value: 'tasks', label: '任务', icon: ListTodo },
  { value: 'ai', label: 'AI 助手', icon: Bot },
] as const

export function CustomerTabs({ customerId, active }: { customerId: string; active: CustomerTab }) {
  return (
    <nav aria-label="客户详情导航" className="flex gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
      {tabs.map(({ value, label, icon: Icon }) => <Link key={value} href={value === 'overview' ? `/customers/${customerId}` : `/customers/${customerId}?tab=${value}`} className={cn('inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-50 hover:text-slate-900', active === value && 'bg-blue-50 text-blue-700')}><Icon className="size-4" />{label}</Link>)}
    </nav>
  )
}
