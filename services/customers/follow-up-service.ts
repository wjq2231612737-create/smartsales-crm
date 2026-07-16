import type { SupabaseClient } from '@supabase/supabase-js'

import { errors } from '@/lib/errors/app-error'
import { canEditFollowUp } from '@/lib/permissions/capabilities'
import { createServerClient } from '@/lib/supabase/server'
import type { FollowUpCreateInput, FollowUpUpdateInput } from '@/lib/validation/follow-ups'
import type { AuthContext, FollowUp, FollowUpType } from '@/types/domain'

export type FollowUpRow = {
  id: string
  organization_id: string
  customer_id: string
  created_by: string
  follow_up_type: FollowUpType
  occurred_at: string
  content: string
  result: string | null
  next_action: string | null
  next_follow_up_at: string | null
  created_at: string
  updated_at: string
  author?: { id: string; full_name: string } | null
}

export interface FollowUpRepository {
  customerAccessible(context: AuthContext, customerId: string): Promise<boolean>
  list(context: AuthContext, customerId: string): Promise<FollowUpRow[]>
  find(context: AuthContext, followUpId: string): Promise<FollowUpRow | null>
  createViaRpc(context: AuthContext, customerId: string, input: FollowUpCreateInput): Promise<FollowUpRow>
  update(context: AuthContext, followUpId: string, values: Partial<FollowUpRow>): Promise<FollowUpRow | null>
  updateCustomerNextFollowUp(context: AuthContext, customerId: string, value: string): Promise<void>
  delete(context: AuthContext, followUpId: string): Promise<boolean>
}

class SupabaseFollowUpRepository implements FollowUpRepository {
  constructor(private readonly client: SupabaseClient) {}

  async customerAccessible(context: AuthContext, customerId: string) {
    let request = this.client.from('customers').select('id').eq('id', customerId).eq('organization_id', context.organizationId).is('deleted_at', null)
    if (context.role === 'sales') request = request.eq('owner_id', context.userId)
    const { data, error } = await request.maybeSingle()
    if (error) throw error
    return Boolean(data)
  }

  async list(context: AuthContext, customerId: string) {
    const { data, error } = await this.client
      .from('follow_ups')
      .select('*, author:profiles!follow_ups_created_by_fkey(id, full_name)')
      .eq('organization_id', context.organizationId)
      .eq('customer_id', customerId)
      .order('occurred_at', { ascending: false })
    if (error) throw error
    return (data ?? []) as FollowUpRow[]
  }

  async find(context: AuthContext, followUpId: string) {
    const { data, error } = await this.client
      .from('follow_ups')
      .select('*, author:profiles!follow_ups_created_by_fkey(id, full_name)')
      .eq('id', followUpId)
      .eq('organization_id', context.organizationId)
      .maybeSingle()
    if (error) throw error
    return data as FollowUpRow | null
  }

  async createViaRpc(context: AuthContext, customerId: string, input: FollowUpCreateInput) {
    const { data, error } = await this.client.rpc('create_follow_up', {
      customer_id: customerId,
      follow_up_type: input.follow_up_type,
      occurred_at: input.occurred_at,
      content: input.content,
      result: input.result,
      next_action: input.next_action,
      next_follow_up_at: input.next_follow_up_at,
      sync_customer_next_follow_up: input.sync_customer_next_follow_up,
    })
    if (error) throw error
    return { ...(data as FollowUpRow), author: { id: context.userId, full_name: context.fullName } }
  }

  async update(context: AuthContext, followUpId: string, values: Partial<FollowUpRow>) {
    const { data, error } = await this.client
      .from('follow_ups')
      .update(values)
      .eq('id', followUpId)
      .eq('organization_id', context.organizationId)
      .select('*, author:profiles!follow_ups_created_by_fkey(id, full_name)')
      .maybeSingle()
    if (error) throw error
    return data as FollowUpRow | null
  }

  async updateCustomerNextFollowUp(context: AuthContext, customerId: string, value: string) {
    const { error } = await this.client.from('customers').update({ next_follow_up_at: value }).eq('id', customerId).eq('organization_id', context.organizationId)
    if (error) throw error
  }

  async delete(context: AuthContext, followUpId: string) {
    const { data, error } = await this.client.from('follow_ups').delete().eq('id', followUpId).eq('organization_id', context.organizationId).select('id').maybeSingle()
    if (error) throw error
    return Boolean(data)
  }
}

function toFollowUp(row: FollowUpRow): FollowUp {
  return {
    id: row.id,
    organizationId: row.organization_id,
    customerId: row.customer_id,
    createdBy: row.created_by,
    ...(row.author ? { author: { id: row.author.id, fullName: row.author.full_name } } : {}),
    followUpType: row.follow_up_type,
    occurredAt: row.occurred_at,
    content: row.content,
    result: row.result,
    nextAction: row.next_action,
    nextFollowUpAt: row.next_follow_up_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

async function source(repository?: FollowUpRepository) {
  return repository ?? new SupabaseFollowUpRepository(await createServerClient())
}

async function assertCustomerAccess(repository: FollowUpRepository, context: AuthContext, customerId: string) {
  if (!(await repository.customerAccessible(context, customerId))) throw errors.notFound()
}

export async function listFollowUps(context: AuthContext, customerId: string, repository?: FollowUpRepository) {
  const repo = await source(repository)
  await assertCustomerAccess(repo, context, customerId)
  return (await repo.list(context, customerId)).sort((a, b) => b.occurred_at.localeCompare(a.occurred_at)).map(toFollowUp)
}

export async function createFollowUp(context: AuthContext, customerId: string, input: FollowUpCreateInput, repository?: FollowUpRepository) {
  const repo = await source(repository)
  await assertCustomerAccess(repo, context, customerId)
  return toFollowUp(await repo.createViaRpc(context, customerId, input))
}

export async function updateFollowUp(context: AuthContext, followUpId: string, input: FollowUpUpdateInput, repository?: FollowUpRepository) {
  const repo = await source(repository)
  const existing = await repo.find(context, followUpId)
  if (!existing) throw errors.notFound()
  if (!canEditFollowUp(context, existing.created_by)) throw errors.forbidden()
  const updated = await repo.update(context, followUpId, {
    ...(input.follow_up_type !== undefined ? { follow_up_type: input.follow_up_type } : {}),
    ...(input.occurred_at !== undefined ? { occurred_at: input.occurred_at } : {}),
    ...(input.content !== undefined ? { content: input.content } : {}),
    ...(input.result !== undefined ? { result: input.result } : {}),
    ...(input.next_action !== undefined ? { next_action: input.next_action } : {}),
    ...(input.next_follow_up_at !== undefined ? { next_follow_up_at: input.next_follow_up_at } : {}),
  })
  if (!updated) throw errors.notFound()
  if (input.sync_customer_next_follow_up && input.next_follow_up_at) {
    await repo.updateCustomerNextFollowUp(context, existing.customer_id, input.next_follow_up_at)
  }
  return toFollowUp(updated)
}

export async function deleteFollowUp(context: AuthContext, followUpId: string, repository?: FollowUpRepository) {
  const repo = await source(repository)
  const existing = await repo.find(context, followUpId)
  if (!existing) throw errors.notFound()
  if (!canEditFollowUp(context, existing.created_by)) throw errors.forbidden()
  if (!(await repo.delete(context, followUpId))) throw errors.notFound()
  return { id: followUpId, deleted: true as const }
}
