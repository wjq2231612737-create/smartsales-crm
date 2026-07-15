import type { TaskStatus } from '@/types/domain'

type OverdueCandidate = {
  dueAt: string | null
  status: TaskStatus
}

export function isTaskOverdue(task: OverdueCandidate, now = new Date()) {
  if (!task.dueAt || task.status === 'done' || task.status === 'cancelled') return false
  return new Date(task.dueAt).getTime() < now.getTime()
}

