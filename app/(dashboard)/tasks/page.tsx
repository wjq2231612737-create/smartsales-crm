import { TaskFilters } from '@/components/tasks/task-filters'
import { TaskForm } from '@/components/tasks/task-form'
import { TaskList } from '@/components/tasks/task-list'
import { requireSession } from '@/lib/auth/session'
import { taskQuerySchema } from '@/lib/validation/tasks'
import { loadTaskOptions } from '@/services/tasks/task-options'
import { listTasks } from '@/services/tasks/task-service'

export default async function TasksPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const context = await requireSession(); const raw = await searchParams; const values = Object.fromEntries(Object.entries(raw).flatMap(([key, value]) => { const first = Array.isArray(value) ? value[0] : value; return first ? [[key, first]] : [] })); const parsed = taskQuerySchema.safeParse(values); const query = parsed.success ? parsed.data : taskQuerySchema.parse({}); const [result, options] = await Promise.all([listTasks(context, query), loadTaskOptions(context)])
  return <div className="space-y-6"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-semibold text-blue-600">工作协作</p><h1 className="mt-1 text-3xl font-bold tracking-tight">任务管理</h1><p className="mt-2 text-slate-500">安排销售行动，追踪截止时间和执行状态。</p></div><TaskForm assignees={context.role === 'sales' ? [{ id: context.userId, fullName: context.fullName }] : options.assignees} customers={options.customers} currentUserId={context.userId} /></div><TaskFilters query={query} role={context.role} /><div className="flex justify-between text-sm text-slate-500"><span>共 {result.meta.total} 项任务</span><span>逾期任务会实时标记</span></div><TaskList tasks={result.items} /></div>
}
