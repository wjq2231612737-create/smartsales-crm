'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { CalendarClock, CircleAlert, UserRound } from 'lucide-react'
import { format } from 'date-fns'
import { zhCN } from 'date-fns/locale'

import { Badge } from '@/components/ui/badge'
import type { TaskView } from '@/services/tasks/task-service'
import type { TaskStatus } from '@/types/domain'

const statusLabels: Record<TaskStatus, string> = { todo: '待处理', in_progress: '进行中', done: '已完成', cancelled: '已取消' }
const priorityLabels = { low: '低优先级', normal: '普通', high: '高优先级' }
const priorityStyles = { low: 'bg-slate-100 text-slate-600', normal: 'bg-blue-50 text-blue-700', high: 'bg-red-50 text-red-700' }
export function TaskCard({ task }: { task: TaskView }) {
  const router = useRouter(); const [pending, setPending] = useState(false)
  async function change(status: TaskStatus) { setPending(true); try { const response = await fetch(`/api/tasks/${task.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ status }) }); if (response.ok) router.refresh() } finally { setPending(false) } }
  return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-slate-950">{task.title}</h3>{task.overdue ? <Badge className="bg-red-50 text-red-700"><CircleAlert className="mr-1 size-3" />已逾期</Badge> : null}</div><p className="mt-2 text-sm leading-6 text-slate-500">{task.description || '暂无任务说明'}</p></div><Badge className={priorityStyles[task.priority]}>{priorityLabels[task.priority]}</Badge></div><div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-500"><span className="flex items-center gap-1.5"><UserRound className="size-3.5" />{task.assignee?.fullName || '当前负责人'}</span><span className="flex items-center gap-1.5"><CalendarClock className="size-3.5" />{task.dueAt ? format(new Date(task.dueAt), 'MM月dd日 HH:mm', { locale: zhCN }) : '无截止时间'}</span>{task.customer ? <span>客户：{task.customer.name}</span> : null}</div><select aria-label={`更新任务 ${task.title}`} value={task.status} disabled={pending} onChange={(event) => change(event.target.value as TaskStatus)} className="mt-4 h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"><option value="todo">{statusLabels.todo}</option><option value="in_progress">{statusLabels.in_progress}</option><option value="done">{statusLabels.done}</option><option value="cancelled">{statusLabels.cancelled}</option></select></article>
}
