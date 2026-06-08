import type { SupabaseClient } from '@supabase/supabase-js'
import { endOfDay, startOfDay } from 'date-fns'

import { isTaskOverdue } from '@/lib/business/tasks'
import { errors } from '@/lib/errors/app-error'
import { canViewTeamTasks } from '@/lib/permissions/capabilities'
import { createServerClient } from '@/lib/supabase/server'
import type { TaskCreateInput, TaskQuery, TaskUpdateInput } from '@/lib/validation/tasks'
import type { AuthContext, CrmTask, TaskPriority, TaskStatus } from '@/types/domain'

export type TaskRow = {
  id: string; organization_id: string; customer_id: string | null; assignee_id: string; created_by: string
  title: string; description: string | null; due_at: string | null; priority: TaskPriority; status: TaskStatus
  completed_at: string | null; created_at: string; updated_at: string
  assignee?: { id: string; full_name: string } | null; customer?: { id: string; name: string } | null
}
export type TaskView = CrmTask & { assignee?: { id: string; fullName: string }; customer?: { id: string; name: string } }

export interface TaskRepository {
  list(context: AuthContext): Promise<TaskRow[]>
  find(context: AuthContext, id: string): Promise<TaskRow | null>
  assigneeExists(organizationId: string, id: string): Promise<boolean>
  customerAccessible(context: AuthContext, customerId: string): Promise<boolean>
  create(values: Omit<TaskRow, 'id' | 'created_at' | 'updated_at' | 'assignee' | 'customer'>): Promise<TaskRow>
  update(context: AuthContext, id: string, values: Partial<TaskRow>): Promise<TaskRow | null>
  delete(context: AuthContext, id: string): Promise<boolean>
}

const selectFields = '*, assignee:profiles!tasks_assignee_id_fkey(id, full_name), customer:customers!tasks_customer_id_fkey(id, name)'
class SupabaseTaskRepository implements TaskRepository {
  constructor(private client: SupabaseClient) {}
  async list(context: AuthContext) { const { data, error } = await this.client.from('tasks').select(selectFields).eq('organization_id', context.organizationId).order('due_at', { ascending: true, nullsFirst: false }); if (error) throw error; return (data ?? []) as TaskRow[] }
  async find(context: AuthContext, id: string) { const { data, error } = await this.client.from('tasks').select(selectFields).eq('id', id).eq('organization_id', context.organizationId).maybeSingle(); if (error) throw error; return data as TaskRow | null }
  async assigneeExists(organizationId: string, id: string) { const { data, error } = await this.client.from('profiles').select('id').eq('id', id).eq('organization_id', organizationId).eq('is_active', true).maybeSingle(); if (error) throw error; return Boolean(data) }
  async customerAccessible(context: AuthContext, customerId: string) { let request = this.client.from('customers').select('id').eq('id', customerId).eq('organization_id', context.organizationId).is('deleted_at', null); if (context.role === 'sales') request = request.eq('owner_id', context.userId); const { data, error } = await request.maybeSingle(); if (error) throw error; return Boolean(data) }
  async create(values: Omit<TaskRow, 'id' | 'created_at' | 'updated_at' | 'assignee' | 'customer'>) { const { data, error } = await this.client.from('tasks').insert(values).select(selectFields).single(); if (error) throw error; return data as TaskRow }
  async update(context: AuthContext, id: string, values: Partial<TaskRow>) { const { data, error } = await this.client.from('tasks').update(values).eq('id', id).eq('organization_id', context.organizationId).select(selectFields).maybeSingle(); if (error) throw error; return data as TaskRow | null }
  async delete(context: AuthContext, id: string) { const { data, error } = await this.client.from('tasks').delete().eq('id', id).eq('organization_id', context.organizationId).select('id').maybeSingle(); if (error) throw error; return Boolean(data) }
}

function mapTask(row: TaskRow, now = new Date()): TaskView { return { id: row.id, organizationId: row.organization_id, customerId: row.customer_id, assigneeId: row.assignee_id, createdBy: row.created_by, title: row.title, description: row.description, dueAt: row.due_at, priority: row.priority, status: row.status, completedAt: row.completed_at, overdue: isTaskOverdue({ dueAt: row.due_at, status: row.status }, now), createdAt: row.created_at, updatedAt: row.updated_at, ...(row.assignee ? { assignee: { id: row.assignee.id, fullName: row.assignee.full_name } } : {}), ...(row.customer ? { customer: row.customer } : {}) } }
async function source(repository?: TaskRepository) { return repository ?? new SupabaseTaskRepository(await createServerClient()) }

export async function listTasks(context: AuthContext, query: TaskQuery, repository?: TaskRepository, now = new Date()) {
  if (query.view === 'team' && !canViewTeamTasks(context.role)) throw errors.forbidden()
  let rows = await (await source(repository)).list(context)
  if (query.view === 'mine') rows = rows.filter((row) => row.assignee_id === context.userId)
  if (query.view === 'today') { const start = startOfDay(now).getTime(); const end = endOfDay(now).getTime(); rows = rows.filter((row) => row.due_at && new Date(row.due_at).getTime() >= start && new Date(row.due_at).getTime() <= end) }
  if (query.view === 'overdue') rows = rows.filter((row) => isTaskOverdue({ dueAt: row.due_at, status: row.status }, now))
  if (query.status) rows = rows.filter((row) => row.status === query.status)
  if (query.priority) rows = rows.filter((row) => row.priority === query.priority)
  if (query.assignee_id) rows = rows.filter((row) => row.assignee_id === query.assignee_id)
  const total = rows.length; const start = (query.page - 1) * query.page_size
  return { items: rows.slice(start, start + query.page_size).map((row) => mapTask(row, now)), meta: { page: query.page, page_size: query.page_size, total } }
}

export async function createTask(context: AuthContext, input: TaskCreateInput, repository?: TaskRepository, now = new Date()) {
  const repo = await source(repository)
  if (context.role === 'sales' && input.assignee_id !== context.userId) throw errors.forbidden()
  if (!(await repo.assigneeExists(context.organizationId, input.assignee_id))) throw errors.notFound('负责人不存在或不可用')
  if (input.customer_id && !(await repo.customerAccessible(context, input.customer_id))) throw errors.notFound()
  return mapTask(await repo.create({ organization_id: context.organizationId, customer_id: input.customer_id, assignee_id: input.assignee_id, created_by: context.userId, title: input.title, description: input.description, due_at: input.due_at, priority: input.priority, status: input.status, completed_at: input.status === 'done' ? now.toISOString() : null }), now)
}

export async function updateTask(context: AuthContext, id: string, input: TaskUpdateInput, repository?: TaskRepository, now = new Date()) {
  const repo = await source(repository); const existing = await repo.find(context, id); if (!existing) throw errors.notFound()
  if (input.assignee_id && input.assignee_id !== existing.assignee_id) { if (context.role === 'sales') throw errors.forbidden(); if (!(await repo.assigneeExists(context.organizationId, input.assignee_id))) throw errors.notFound('负责人不存在或不可用') }
  if (input.customer_id && !(await repo.customerAccessible(context, input.customer_id))) throw errors.notFound()
  const status = input.status ?? existing.status
  const updated = await repo.update(context, id, { ...(input.title !== undefined ? { title: input.title } : {}), ...(input.description !== undefined ? { description: input.description } : {}), ...(input.customer_id !== undefined ? { customer_id: input.customer_id } : {}), ...(input.assignee_id !== undefined ? { assignee_id: input.assignee_id } : {}), ...(input.due_at !== undefined ? { due_at: input.due_at } : {}), ...(input.priority !== undefined ? { priority: input.priority } : {}), ...(input.status !== undefined ? { status: input.status } : {}), completed_at: status === 'done' ? existing.completed_at ?? now.toISOString() : null })
  if (!updated) throw errors.notFound(); return mapTask(updated, now)
}

export async function deleteTask(context: AuthContext, id: string, repository?: TaskRepository) { if (!(await (await source(repository)).delete(context, id))) throw errors.notFound(); return { id, deleted: true as const } }
