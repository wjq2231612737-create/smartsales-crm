import type { SupabaseClient } from '@supabase/supabase-js'

import { deriveOpportunityStatus, normalizeOpportunityProbability } from '@/lib/business/opportunities'
import { errors } from '@/lib/errors/app-error'
import { canTransferOwnership } from '@/lib/permissions/capabilities'
import { createServerClient } from '@/lib/supabase/server'
import type { OpportunityCreateInput, OpportunityUpdateInput } from '@/lib/validation/opportunities'
import type { AuthContext, Opportunity, OpportunityStage } from '@/types/domain'

export type OpportunityRow = {
  id: string
  organization_id: string
  customer_id: string
  owner_id: string
  created_by: string
  name: string
  stage: OpportunityStage
  amount: number
  probability: number
  expected_close_date: string | null
  notes: string | null
  created_at: string
  updated_at: string
  customer?: { id: string; name: string } | null
  owner?: { id: string; full_name: string } | null
}

export interface OpportunityRepository {
  list(context: AuthContext): Promise<OpportunityRow[]>
  find(context: AuthContext, id: string): Promise<OpportunityRow | null>
  customerAccessible(context: AuthContext, customerId: string): Promise<boolean>
  ownerExists(organizationId: string, ownerId: string): Promise<boolean>
  create(values: Omit<OpportunityRow, 'id' | 'created_at' | 'updated_at' | 'customer' | 'owner'>): Promise<OpportunityRow>
  update(context: AuthContext, id: string, values: Partial<OpportunityRow>): Promise<OpportunityRow | null>
  changeStageViaRpc(context: AuthContext, id: string, stage: OpportunityStage): Promise<OpportunityRow | null>
  delete(context: AuthContext, id: string): Promise<boolean>
}

export type OpportunityView = Opportunity & {
  customer?: { id: string; name: string }
  owner?: { id: string; fullName: string }
}

const selectFields = '*, customer:customers!opportunities_customer_id_fkey(id, name), owner:profiles!opportunities_owner_id_fkey(id, full_name)'

class SupabaseOpportunityRepository implements OpportunityRepository {
  constructor(private readonly client: SupabaseClient) {}

  async list(context: AuthContext) {
    let request = this.client.from('opportunities').select(selectFields).eq('organization_id', context.organizationId)
    if (context.role === 'sales') request = request.eq('owner_id', context.userId)
    const { data, error } = await request.order('updated_at', { ascending: false })
    if (error) throw error
    return (data ?? []) as OpportunityRow[]
  }

  async find(context: AuthContext, id: string) {
    let request = this.client.from('opportunities').select(selectFields).eq('id', id).eq('organization_id', context.organizationId)
    if (context.role === 'sales') request = request.eq('owner_id', context.userId)
    const { data, error } = await request.maybeSingle()
    if (error) throw error
    return data as OpportunityRow | null
  }

  async customerAccessible(context: AuthContext, customerId: string) {
    let request = this.client.from('customers').select('id').eq('id', customerId).eq('organization_id', context.organizationId).is('deleted_at', null)
    if (context.role === 'sales') request = request.eq('owner_id', context.userId)
    const { data, error } = await request.maybeSingle()
    if (error) throw error
    return Boolean(data)
  }

  async ownerExists(organizationId: string, ownerId: string) {
    const { data, error } = await this.client.from('profiles').select('id').eq('id', ownerId).eq('organization_id', organizationId).eq('is_active', true).maybeSingle()
    if (error) throw error
    return Boolean(data)
  }

  async create(values: Omit<OpportunityRow, 'id' | 'created_at' | 'updated_at' | 'customer' | 'owner'>) {
    const { data, error } = await this.client.from('opportunities').insert(values).select(selectFields).single()
    if (error) throw error
    return data as OpportunityRow
  }

  async update(context: AuthContext, id: string, values: Partial<OpportunityRow>) {
    let request = this.client.from('opportunities').update(values).eq('id', id).eq('organization_id', context.organizationId)
    if (context.role === 'sales') request = request.eq('owner_id', context.userId)
    const { data, error } = await request.select(selectFields).maybeSingle()
    if (error) throw error
    return data as OpportunityRow | null
  }

  async changeStageViaRpc(_context: AuthContext, id: string, stage: OpportunityStage) {
    const { data, error } = await this.client.rpc('change_opportunity_stage', { opportunity_id: id, new_stage: stage })
    if (error) {
      if (error.code === 'P0002') return null
      throw error
    }
    return data as OpportunityRow
  }

  async delete(context: AuthContext, id: string) {
    let request = this.client.from('opportunities').delete().eq('id', id).eq('organization_id', context.organizationId)
    if (context.role === 'sales') request = request.eq('owner_id', context.userId)
    const { data, error } = await request.select('id').maybeSingle()
    if (error) throw error
    return Boolean(data)
  }
}

function toOpportunity(row: OpportunityRow): OpportunityView {
  return {
    id: row.id,
    organizationId: row.organization_id,
    customerId: row.customer_id,
    ownerId: row.owner_id,
    name: row.name,
    stage: row.stage,
    status: deriveOpportunityStatus(row.stage),
    amount: Number(row.amount),
    probability: normalizeOpportunityProbability(row.stage, row.probability),
    expectedCloseDate: row.expected_close_date,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...(row.customer ? { customer: row.customer } : {}),
    ...(row.owner ? { owner: { id: row.owner.id, fullName: row.owner.full_name } } : {}),
  }
}

async function source(repository?: OpportunityRepository) { return repository ?? new SupabaseOpportunityRepository(await createServerClient()) }

export async function listOpportunities(context: AuthContext, repository?: OpportunityRepository) {
  return (await (await source(repository)).list(context)).map(toOpportunity)
}

export async function getOpportunity(context: AuthContext, id: string, repository?: OpportunityRepository) {
  const row = await (await source(repository)).find(context, id)
  if (!row) throw errors.notFound()
  return toOpportunity(row)
}

export async function createOpportunity(context: AuthContext, input: OpportunityCreateInput, repository?: OpportunityRepository) {
  const repo = await source(repository)
  if (!(await repo.customerAccessible(context, input.customer_id))) throw errors.notFound()
  const ownerId = input.owner_id ?? context.userId
  if (context.role === 'sales' && ownerId !== context.userId) throw errors.forbidden()
  if (!(await repo.ownerExists(context.organizationId, ownerId))) throw errors.notFound('负责人不存在或不可用')
  return toOpportunity(await repo.create({
    organization_id: context.organizationId,
    customer_id: input.customer_id,
    owner_id: ownerId,
    created_by: context.userId,
    name: input.name,
    stage: input.stage,
    amount: input.amount,
    probability: normalizeOpportunityProbability(input.stage, input.probability),
    expected_close_date: input.expected_close_date,
    notes: input.notes,
  }))
}

export async function updateOpportunity(context: AuthContext, id: string, input: OpportunityUpdateInput, repository?: OpportunityRepository) {
  const repo = await source(repository)
  const existing = await repo.find(context, id)
  if (!existing) throw errors.notFound()
  if (input.customer_id && input.customer_id !== existing.customer_id && !(await repo.customerAccessible(context, input.customer_id))) throw errors.notFound()
  if (input.owner_id && input.owner_id !== existing.owner_id) {
    if (!canTransferOwnership(context.role)) throw errors.forbidden()
    if (!(await repo.ownerExists(context.organizationId, input.owner_id))) throw errors.notFound('负责人不存在或不可用')
  }
  const stage = input.stage ?? existing.stage
  const probability = normalizeOpportunityProbability(stage, input.probability ?? existing.probability)
  const updated = await repo.update(context, id, {
    ...(input.name !== undefined ? { name: input.name } : {}),
    ...(input.customer_id !== undefined ? { customer_id: input.customer_id } : {}),
    ...(input.owner_id !== undefined ? { owner_id: input.owner_id } : {}),
    ...(input.stage !== undefined ? { stage: input.stage } : {}),
    ...(input.amount !== undefined ? { amount: input.amount } : {}),
    probability,
    ...(input.expected_close_date !== undefined ? { expected_close_date: input.expected_close_date } : {}),
    ...(input.notes !== undefined ? { notes: input.notes } : {}),
  })
  if (!updated) throw errors.notFound()
  return toOpportunity(updated)
}

export async function changeStage(context: AuthContext, id: string, stage: OpportunityStage, repository?: OpportunityRepository) {
  const repo = await source(repository)
  if (!(await repo.find(context, id))) throw errors.notFound()
  const changed = await repo.changeStageViaRpc(context, id, stage)
  if (!changed) throw errors.notFound()
  return toOpportunity(changed)
}

export async function deleteOpportunity(context: AuthContext, id: string, repository?: OpportunityRepository) {
  if (!(await (await source(repository)).delete(context, id))) throw errors.notFound()
  return { id, deleted: true as const }
}
