import { describe, expect, it } from 'vitest'

import {
  changeStage,
  createOpportunity,
  deleteOpportunity,
  getOpportunity,
  listOpportunities,
  updateOpportunity,
  type OpportunityRepository,
  type OpportunityRow,
} from '@/services/opportunities/opportunity-service'
import { opportunityCreateSchema } from '@/lib/validation/opportunities'
import type { AuthContext, OpportunityStage } from '@/types/domain'

const now = '2026-07-15T00:00:00.000Z'

function context(role: 'sales' | 'manager', userId: string): AuthContext {
  return { userId, organizationId: 'org-1', role, fullName: userId, email: `${userId}@example.com` }
}

function opportunity(id: string, ownerId: string, customerId = 'customer-1'): OpportunityRow {
  return {
    id,
    organization_id: 'org-1',
    customer_id: customerId,
    owner_id: ownerId,
    created_by: ownerId,
    name: `商机 ${id}`,
    stage: 'initial',
    amount: 100000,
    probability: 10,
    expected_close_date: '2026-08-31',
    notes: null,
    created_at: now,
    updated_at: now,
    customer: { id: customerId, name: '未来科技' },
    owner: { id: ownerId, full_name: ownerId },
  }
}

class MemoryOpportunityRepository implements OpportunityRepository {
  rows = [opportunity('opp-1', 'sales-1'), opportunity('opp-2', 'sales-2', 'customer-2')]
  customerOwners: Record<string, string> = { 'customer-1': 'sales-1', 'customer-2': 'sales-2' }
  auditActions: string[] = []

  async list(ctx: AuthContext) { return this.rows.filter((row) => row.organization_id === ctx.organizationId && (ctx.role !== 'sales' || row.owner_id === ctx.userId)) }
  async find(ctx: AuthContext, id: string) { return (await this.list(ctx)).find((row) => row.id === id) ?? null }
  async customerAccessible(ctx: AuthContext, customerId: string) { return this.customerOwners[customerId] !== undefined && (ctx.role !== 'sales' || this.customerOwners[customerId] === ctx.userId) }
  async ownerExists(_organizationId: string, ownerId: string) { return ['sales-1', 'sales-2', 'manager-1'].includes(ownerId) }
  async create(values: Omit<OpportunityRow, 'id' | 'created_at' | 'updated_at' | 'customer' | 'owner'>) { const row = { ...opportunity(`opp-${this.rows.length + 1}`, values.owner_id, values.customer_id), ...values }; this.rows.push(row); return row }
  async update(ctx: AuthContext, id: string, values: Partial<OpportunityRow>) { const row = await this.find(ctx, id); if (!row) return null; Object.assign(row, values); return row }
  async changeStageViaRpc(ctx: AuthContext, id: string, stage: OpportunityStage) { const row = await this.find(ctx, id); if (!row) return null; row.stage = stage; if (stage === 'won') row.probability = 100; if (stage === 'lost') row.probability = 0; this.auditActions.push(`stage:${stage}`); return row }
  async delete(ctx: AuthContext, id: string) { const row = await this.find(ctx, id); if (!row) return false; this.rows.splice(this.rows.indexOf(row), 1); return true }
}

const input = opportunityCreateSchema.parse({
  name: '数字化升级项目',
  customer_id: '2e94a943-c9c5-4c03-a96a-4b87af877226',
  stage: 'discovery',
  amount: 280000,
  probability: 35,
  expected_close_date: '2026-09-30',
})

describe('opportunity pipeline service', () => {
  it('scopes sales opportunities to the owner while managers see the organization', async () => {
    const repository = new MemoryOpportunityRepository()
    expect(await listOpportunities(context('sales', 'sales-1'), repository)).toHaveLength(1)
    expect(await listOpportunities(context('manager', 'manager-1'), repository)).toHaveLength(2)
  })

  it('rejects creation for an inaccessible customer', async () => {
    const repository = new MemoryOpportunityRepository()
    await expect(createOpportunity(context('sales', 'sales-1'), { ...input, customer_id: 'customer-2' }, repository)).rejects.toMatchObject({ code: 'NOT_FOUND' })
  })

  it('creates and edits an authorized opportunity', async () => {
    const repository = new MemoryOpportunityRepository()
    repository.customerOwners[input.customer_id] = 'sales-1'
    const created = await createOpportunity(context('sales', 'sales-1'), input, repository)
    const updated = await updateOpportunity(context('sales', 'sales-1'), created.id, { name: '升级项目二期', amount: 360000 }, repository)
    expect(updated).toMatchObject({ name: '升级项目二期', amount: 360000, status: 'open' })
  })

  it('changes stages atomically and derives won and lost probability rules', async () => {
    const repository = new MemoryOpportunityRepository()
    const won = await changeStage(context('sales', 'sales-1'), 'opp-1', 'won', repository)
    expect(won).toMatchObject({ stage: 'won', probability: 100, status: 'won' })
    const lost = await changeStage(context('sales', 'sales-1'), 'opp-1', 'lost', repository)
    expect(lost).toMatchObject({ stage: 'lost', probability: 0, status: 'lost' })
    expect(repository.auditActions).toEqual(['stage:won', 'stage:lost'])
  })

  it('deletes authorized opportunities and returns safe not found errors afterward', async () => {
    const repository = new MemoryOpportunityRepository()
    await deleteOpportunity(context('sales', 'sales-1'), 'opp-1', repository)
    await expect(getOpportunity(context('sales', 'sales-1'), 'opp-1', repository)).rejects.toMatchObject({ code: 'NOT_FOUND', status: 404 })
    await expect(getOpportunity(context('sales', 'sales-1'), 'opp-2', repository)).rejects.toMatchObject({ code: 'NOT_FOUND', status: 404 })
  })
})
