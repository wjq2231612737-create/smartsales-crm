import type { SupabaseClient } from '@supabase/supabase-js'
import { endOfDay, startOfMonth } from 'date-fns'

import { isTaskOverdue } from '@/lib/business/tasks'
import { createServerClient } from '@/lib/supabase/server'
import type { AuthContext, OpportunityStage, TaskPriority, TaskStatus } from '@/types/domain'

export type DashboardData = {
  customers: { id: string; owner_id: string; name: string; status: string; next_follow_up_at: string | null; deleted_at: string | null; created_at: string }[]
  opportunities: { id: string; owner_id: string; name: string; stage: OpportunityStage; amount: number; updated_at: string }[]
  tasks: { id: string; assignee_id: string; title: string; status: TaskStatus; due_at: string | null; priority: TaskPriority }[]
  followUps: { id: string; customer_id: string; created_by: string; content: string; occurred_at: string; author_name: string; customer_name: string }[]
}

export interface DashboardRepository { load(context: AuthContext): Promise<DashboardData> }

class SupabaseDashboardRepository implements DashboardRepository {
  constructor(private client: SupabaseClient) {}
  async load(context: AuthContext): Promise<DashboardData> {
    let customers = this.client.from('customers').select('id, owner_id, name, status, next_follow_up_at, deleted_at, created_at').eq('organization_id', context.organizationId)
    let opportunities = this.client.from('opportunities').select('id, owner_id, name, stage, amount, updated_at').eq('organization_id', context.organizationId)
    let tasks = this.client.from('tasks').select('id, assignee_id, title, status, due_at, priority').eq('organization_id', context.organizationId)
    if (context.role === 'sales') { customers = customers.eq('owner_id', context.userId); opportunities = opportunities.eq('owner_id', context.userId); tasks = tasks.eq('assignee_id', context.userId) }
    const [customerResult, opportunityResult, taskResult, followUpResult] = await Promise.all([
      customers,
      opportunities,
      tasks,
      this.client.from('follow_ups').select('id, customer_id, created_by, content, occurred_at, author:profiles!follow_ups_created_by_fkey(full_name), customer:customers!follow_ups_customer_id_fkey(name)').eq('organization_id', context.organizationId).order('occurred_at', { ascending: false }).limit(30),
    ])
    for (const result of [customerResult, opportunityResult, taskResult, followUpResult]) if (result.error) throw result.error
    return {
      customers: (customerResult.data ?? []) as DashboardData['customers'],
      opportunities: (opportunityResult.data ?? []) as DashboardData['opportunities'],
      tasks: (taskResult.data ?? []) as DashboardData['tasks'],
      followUps: (followUpResult.data ?? []).map((item) => ({ id: item.id, customer_id: item.customer_id, created_by: item.created_by, content: item.content, occurred_at: item.occurred_at, author_name: (item.author as unknown as { full_name?: string } | null)?.full_name ?? '团队成员', customer_name: (item.customer as unknown as { name?: string } | null)?.name ?? '客户' })),
    }
  }
}

const stages: OpportunityStage[] = ['initial', 'discovery', 'proposal', 'negotiation', 'won', 'lost']
export async function getDashboardSummary(context: AuthContext, repository?: DashboardRepository, now = new Date()) {
  const source = repository ?? new SupabaseDashboardRepository(await createServerClient())
  const data = await source.load(context)
  const customers = data.customers.filter((item) => !item.deleted_at)
  const monthStart = startOfMonth(now).getTime(); const todayEnd = endOfDay(now).getTime()
  const activeOpportunities = data.opportunities.filter((item) => item.stage !== 'won' && item.stage !== 'lost')
  const metrics = {
    customerTotal: customers.length,
    monthlyNewCustomers: customers.filter((item) => new Date(item.created_at).getTime() >= monthStart).length,
    followUpDue: customers.filter((item) => item.next_follow_up_at && new Date(item.next_follow_up_at).getTime() <= todayEnd).length,
    overdueTasks: data.tasks.filter((item) => isTaskOverdue({ dueAt: item.due_at, status: item.status }, now)).length,
    activeOpportunityAmount: activeOpportunities.reduce((sum, item) => sum + Number(item.amount), 0),
    monthlyWonAmount: data.opportunities.filter((item) => item.stage === 'won' && new Date(item.updated_at).getTime() >= monthStart).reduce((sum, item) => sum + Number(item.amount), 0),
  }
  return {
    metrics,
    stageDistribution: stages.map((stage) => { const rows = data.opportunities.filter((item) => item.stage === stage); return { stage, count: rows.length, amount: rows.reduce((sum, item) => sum + Number(item.amount), 0) } }),
    dueTasks: data.tasks.filter((item) => item.status !== 'done' && item.status !== 'cancelled').sort((a, b) => (a.due_at ? new Date(a.due_at).getTime() : Infinity) - (b.due_at ? new Date(b.due_at).getTime() : Infinity)).slice(0, 8).map((item) => ({ ...item, overdue: isTaskOverdue({ dueAt: item.due_at, status: item.status }, now) })),
    recentActivities: data.followUps.sort((a, b) => b.occurred_at.localeCompare(a.occurred_at)).slice(0, 10),
  }
}
export type DashboardSummary = Awaited<ReturnType<typeof getDashboardSummary>>
