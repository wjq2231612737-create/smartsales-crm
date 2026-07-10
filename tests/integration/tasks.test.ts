import { describe, expect, it } from 'vitest'

import { createTask, listTasks, updateTask, type TaskRepository, type TaskRow } from '@/services/tasks/task-service'
import { taskCreateSchema, taskQuerySchema } from '@/lib/validation/tasks'
import type { AuthContext } from '@/types/domain'

const NOW = new Date('2026-07-15T08:00:00.000Z')
function context(role: 'sales' | 'manager', userId: string): AuthContext { return { userId, organizationId: 'org-1', role, fullName: userId, email: `${userId}@example.com` } }
function task(id: string, assigneeId: string, dueAt: string | null, status: TaskRow['status'] = 'todo'): TaskRow { return { id, organization_id: 'org-1', customer_id: null, assignee_id: assigneeId, created_by: 'manager-1', title: id, description: null, due_at: dueAt, priority: 'normal', status, completed_at: status === 'done' ? NOW.toISOString() : null, created_at: NOW.toISOString(), updated_at: NOW.toISOString(), assignee: { id: assigneeId, full_name: assigneeId }, customer: null } }

class MemoryTaskRepository implements TaskRepository {
  rows = [task('today', 'sales-1', '2026-07-15T12:00:00.000Z'), task('overdue', 'sales-1', '2026-07-14T08:00:00.000Z'), task('other', 'sales-2', '2026-07-16T08:00:00.000Z')]
  async list(ctx: AuthContext) { return this.rows.filter((row) => row.organization_id === ctx.organizationId && (ctx.role !== 'sales' || row.assignee_id === ctx.userId || row.created_by === ctx.userId)) }
  async find(ctx: AuthContext, id: string) { return (await this.list(ctx)).find((row) => row.id === id) ?? null }
  async assigneeExists(_org: string, id: string) { return ['sales-1', 'sales-2', 'manager-1'].includes(id) }
  async customerAccessible() { return true }
  async create(values: Omit<TaskRow, 'id' | 'created_at' | 'updated_at' | 'assignee' | 'customer'>) { const row = { ...task(`task-${this.rows.length + 1}`, values.assignee_id, values.due_at, values.status), ...values }; this.rows.push(row); return row }
  async update(ctx: AuthContext, id: string, values: Partial<TaskRow>) { const row = await this.find(ctx, id); if (!row) return null; Object.assign(row, values); return row }
  async delete() { return true }
}

describe('task service views and lifecycle', () => {
  it('scopes mine and team views by role', async () => {
    const repository = new MemoryTaskRepository()
    const mine = await listTasks(context('sales', 'sales-1'), taskQuerySchema.parse({ view: 'mine' }), repository, NOW)
    expect(mine.items.map((item) => item.id)).toEqual(['today', 'overdue'])
    const team = await listTasks(context('manager', 'manager-1'), taskQuerySchema.parse({ view: 'team' }), repository, NOW)
    expect(team.items).toHaveLength(3)
  })
  it('rejects team view for sales users', async () => {
    await expect(listTasks(context('sales', 'sales-1'), taskQuerySchema.parse({ view: 'team' }), new MemoryTaskRepository(), NOW)).rejects.toMatchObject({ code: 'FORBIDDEN' })
  })
  it('filters today and overdue tasks and derives overdue state', async () => {
    const repository = new MemoryTaskRepository(); const ctx = context('sales', 'sales-1')
    const today = await listTasks(ctx, taskQuerySchema.parse({ view: 'today' }), repository, NOW)
    const overdue = await listTasks(ctx, taskQuerySchema.parse({ view: 'overdue' }), repository, NOW)
    expect(today.items.map((item) => item.id)).toEqual(['today'])
    expect(overdue.items.map((item) => item.id)).toEqual(['overdue'])
    expect(overdue.items[0]?.overdue).toBe(true)
  })
  it('sets and clears completed time when status changes', async () => {
    const repository = new MemoryTaskRepository(); const ctx = context('sales', 'sales-1')
    const done = await updateTask(ctx, 'today', { status: 'done' }, repository, NOW)
    expect(done.completedAt).toBe(NOW.toISOString())
    expect(done.overdue).toBe(false)
    const reopened = await updateTask(ctx, 'today', { status: 'in_progress' }, repository, NOW)
    expect(reopened.completedAt).toBeNull()
  })
  it('supports cancellation without marking the task complete', async () => {
    const repository = new MemoryTaskRepository()
    const cancelled = await updateTask(context('sales', 'sales-1'), 'today', { status: 'cancelled' }, repository, NOW)
    expect(cancelled).toMatchObject({ status: 'cancelled', completedAt: null, overdue: false })
  })
  it('validates create input and creates a self assigned sales task', async () => {
    const repository = new MemoryTaskRepository()
    expect(() => taskCreateSchema.parse({ title: '', assignee_id: 'bad' })).toThrow()
    const input = taskCreateSchema.parse({ title: '发送报价', assignee_id: '1448ac72-705b-4aa7-b54a-ec885ca0239d', due_at: null })
    repository.assigneeExists = async () => true
    const created = await createTask(context('sales', 'sales-1'), { ...input, assignee_id: 'sales-1' }, repository, NOW)
    expect(created).toMatchObject({ title: '发送报价', assigneeId: 'sales-1', overdue: false })
  })
})
