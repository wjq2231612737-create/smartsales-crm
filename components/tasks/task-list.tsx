import { ListTodo } from 'lucide-react'
import { EmptyState } from '@/components/ui/empty-state'
import type { TaskView } from '@/services/tasks/task-service'
import { TaskCard } from './task-card'
export function TaskList({ tasks }: { tasks: TaskView[] }) { return tasks.length === 0 ? <EmptyState icon={ListTodo} title="暂无任务" description="当前视图没有符合条件的任务，可以新建任务安排下一步工作。" /> : <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">{tasks.map((task) => <TaskCard key={task.id} task={task} />)}</div> }
