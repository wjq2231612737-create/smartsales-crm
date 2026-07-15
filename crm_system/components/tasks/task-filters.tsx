import Link from 'next/link'
import { cn } from '@/lib/utils'
import type { AppRole } from '@/types/domain'
import type { TaskQuery } from '@/lib/validation/tasks'

const views = [{ value: 'mine', label: '我的任务' }, { value: 'team', label: '团队任务' }, { value: 'today', label: '今日到期' }, { value: 'overdue', label: '已逾期' }] as const
export function TaskFilters({ query, role }: { query: TaskQuery; role: AppRole }) {
  return <div className="flex gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">{views.filter((item) => item.value !== 'team' || role !== 'sales').map((item) => <Link key={item.value} href={`/tasks?view=${item.value}`} className={cn('shrink-0 rounded-xl px-4 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-50', query.view === item.value && 'bg-blue-50 text-blue-700')}>{item.label}</Link>)}</div>
}
