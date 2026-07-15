import { describe, expect, it } from 'vitest'

import { getDashboardSummary, type DashboardData, type DashboardRepository } from '@/services/dashboard/dashboard-service'
import type { AuthContext } from '@/types/domain'

const now = new Date('2026-07-15T08:00:00.000Z')
function context(role: 'sales' | 'manager', userId: string): AuthContext { return { userId, organizationId: 'org-1', role, fullName: userId, email: `${userId}@example.com` } }

const data: DashboardData = {
  customers: [
    { id: 'c1', owner_id: 'sales-1', name: '甲客户', status: 'qualified', next_follow_up_at: '2026-07-15T10:00:00.000Z', deleted_at: null, created_at: '2026-07-02T00:00:00.000Z' },
    { id: 'c2', owner_id: 'sales-2', name: '乙客户', status: 'lead', next_follow_up_at: null, deleted_at: null, created_at: '2026-06-01T00:00:00.000Z' },
    { id: 'c3', owner_id: 'sales-1', name: '已删除客户', status: 'lead', next_follow_up_at: null, deleted_at: '2026-07-10T00:00:00.000Z', created_at: '2026-07-03T00:00:00.000Z' },
  ],
  opportunities: [
    { id: 'o1', owner_id: 'sales-1', name: '甲商机', stage: 'proposal', amount: 100000, updated_at: '2026-07-10T00:00:00.000Z' },
    { id: 'o2', owner_id: 'sales-2', name: '乙商机', stage: 'won', amount: 200000, updated_at: '2026-07-08T00:00:00.000Z' },
  ],
  tasks: [
    { id: 't1', assignee_id: 'sales-1', title: '发送报价', status: 'todo', due_at: '2026-07-14T00:00:00.000Z', priority: 'high' },
    { id: 't2', assignee_id: 'sales-2', title: '安排演示', status: 'todo', due_at: '2026-07-16T00:00:00.000Z', priority: 'normal' },
  ],
  followUps: [
    { id: 'f1', customer_id: 'c1', created_by: 'sales-1', content: '完成产品演示', occurred_at: '2026-07-14T08:00:00.000Z', author_name: '销售一', customer_name: '甲客户' },
    { id: 'f2', customer_id: 'c2', created_by: 'sales-2', content: '发送资料', occurred_at: '2026-07-13T08:00:00.000Z', author_name: '销售二', customer_name: '乙客户' },
  ],
}

class MemoryDashboardRepository implements DashboardRepository {
  async load(ctx: AuthContext) {
    if (ctx.role !== 'sales') return data
    const customerIds = data.customers.filter((item) => item.owner_id === ctx.userId).map((item) => item.id)
    return {
      customers: data.customers.filter((item) => item.owner_id === ctx.userId),
      opportunities: data.opportunities.filter((item) => item.owner_id === ctx.userId),
      tasks: data.tasks.filter((item) => item.assignee_id === ctx.userId),
      followUps: data.followUps.filter((item) => customerIds.includes(item.customer_id)),
    }
  }
}

describe('role scoped dashboard', () => {
  it('aggregates organization totals for managers and excludes deleted customers', async () => {
    const summary = await getDashboardSummary(context('manager', 'manager-1'), new MemoryDashboardRepository(), now)
    expect(summary.metrics).toEqual({ customerTotal: 2, monthlyNewCustomers: 1, followUpDue: 1, overdueTasks: 1, activeOpportunityAmount: 100000, monthlyWonAmount: 200000 })
    expect(summary.stageDistribution).toEqual(expect.arrayContaining([{ stage: 'proposal', count: 1, amount: 100000 }, { stage: 'won', count: 1, amount: 200000 }]))
    expect(summary.dueTasks).toHaveLength(2)
    expect(summary.recentActivities).toHaveLength(2)
  })
  it('limits sales metrics, tasks, opportunities and activities to authorized records', async () => {
    const summary = await getDashboardSummary(context('sales', 'sales-1'), new MemoryDashboardRepository(), now)
    expect(summary.metrics).toEqual({ customerTotal: 1, monthlyNewCustomers: 1, followUpDue: 1, overdueTasks: 1, activeOpportunityAmount: 100000, monthlyWonAmount: 0 })
    expect(summary.dueTasks.map((item) => item.id)).toEqual(['t1'])
    expect(summary.recentActivities.map((item) => item.id)).toEqual(['f1'])
  })
})
