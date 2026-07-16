import type { SupabaseClient } from '@supabase/supabase-js'

import { errors } from '@/lib/errors/app-error'
import { createServerClient } from '@/lib/supabase/server'
import type { ContactCreateInput, ContactUpdateInput } from '@/lib/validation/contacts'
import type { AuthContext, Contact } from '@/types/domain'

export type ContactRow = {
  id: string
  organization_id: string
  customer_id: string
  name: string
  title: string | null
  phone: string | null
  email: string | null
  is_primary: boolean
  notes: string | null
  created_at: string
  updated_at: string
}

export interface ContactRepository {
  customerAccessible(context: AuthContext, customerId: string): Promise<boolean>
  list(context: AuthContext, customerId: string): Promise<ContactRow[]>
  find(context: AuthContext, contactId: string): Promise<ContactRow | null>
  create(values: Omit<ContactRow, 'id' | 'created_at' | 'updated_at'>): Promise<ContactRow>
  update(context: AuthContext, contactId: string, values: Partial<ContactRow>): Promise<ContactRow | null>
  delete(context: AuthContext, contactId: string): Promise<boolean>
}

class SupabaseContactRepository implements ContactRepository {
  constructor(private readonly client: SupabaseClient) {}

  async customerAccessible(context: AuthContext, customerId: string) {
    let request = this.client
      .from('customers')
      .select('id')
      .eq('id', customerId)
      .eq('organization_id', context.organizationId)
      .is('deleted_at', null)
    if (context.role === 'sales') request = request.eq('owner_id', context.userId)
    const { data, error } = await request.maybeSingle()
    if (error) throw error
    return Boolean(data)
  }

  async list(context: AuthContext, customerId: string) {
    const { data, error } = await this.client
      .from('contacts')
      .select('*')
      .eq('organization_id', context.organizationId)
      .eq('customer_id', customerId)
      .order('is_primary', { ascending: false })
      .order('created_at', { ascending: true })
    if (error) throw error
    return (data ?? []) as ContactRow[]
  }

  async find(context: AuthContext, contactId: string) {
    const { data, error } = await this.client
      .from('contacts')
      .select('*')
      .eq('id', contactId)
      .eq('organization_id', context.organizationId)
      .maybeSingle()
    if (error) throw error
    return data as ContactRow | null
  }

  async create(values: Omit<ContactRow, 'id' | 'created_at' | 'updated_at'>) {
    const { data, error } = await this.client.from('contacts').insert(values).select('*').single()
    if (error) throw error
    return data as ContactRow
  }

  async update(context: AuthContext, contactId: string, values: Partial<ContactRow>) {
    const { data, error } = await this.client
      .from('contacts')
      .update(values)
      .eq('id', contactId)
      .eq('organization_id', context.organizationId)
      .select('*')
      .maybeSingle()
    if (error) throw error
    return data as ContactRow | null
  }

  async delete(context: AuthContext, contactId: string) {
    const { data, error } = await this.client
      .from('contacts')
      .delete()
      .eq('id', contactId)
      .eq('organization_id', context.organizationId)
      .select('id')
      .maybeSingle()
    if (error) throw error
    return Boolean(data)
  }
}

function toContact(row: ContactRow): Contact {
  return {
    id: row.id,
    organizationId: row.organization_id,
    customerId: row.customer_id,
    name: row.name,
    title: row.title,
    email: row.email,
    phone: row.phone,
    isPrimary: row.is_primary,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

async function source(repository?: ContactRepository) {
  return repository ?? new SupabaseContactRepository(await createServerClient())
}

async function assertCustomerAccess(repository: ContactRepository, context: AuthContext, customerId: string) {
  if (!(await repository.customerAccessible(context, customerId))) throw errors.notFound()
}

function primaryConflict(error: unknown) {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === '23505'
}

export async function listContacts(context: AuthContext, customerId: string, repository?: ContactRepository) {
  const repo = await source(repository)
  await assertCustomerAccess(repo, context, customerId)
  const rows = await repo.list(context, customerId)
  return rows
    .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.created_at.localeCompare(b.created_at))
    .map(toContact)
}

export async function createContact(context: AuthContext, customerId: string, input: ContactCreateInput, repository?: ContactRepository) {
  const repo = await source(repository)
  await assertCustomerAccess(repo, context, customerId)
  try {
    return toContact(await repo.create({
      organization_id: context.organizationId,
      customer_id: customerId,
      name: input.name,
      title: input.title,
      phone: input.phone,
      email: input.email,
      is_primary: input.is_primary,
      notes: input.notes,
    }))
  } catch (error) {
    if (primaryConflict(error)) throw errors.conflict('该客户已有主联系人', { is_primary: '每位客户只能设置一位主联系人' })
    throw error
  }
}

export async function updateContact(context: AuthContext, contactId: string, input: ContactUpdateInput, repository?: ContactRepository) {
  const repo = await source(repository)
  if (!(await repo.find(context, contactId))) throw errors.notFound()
  try {
    const updated = await repo.update(context, contactId, {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.is_primary !== undefined ? { is_primary: input.is_primary } : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
    })
    if (!updated) throw errors.notFound()
    return toContact(updated)
  } catch (error) {
    if (primaryConflict(error)) throw errors.conflict('该客户已有主联系人', { is_primary: '每位客户只能设置一位主联系人' })
    throw error
  }
}

export async function deleteContact(context: AuthContext, contactId: string, repository?: ContactRepository) {
  const repo = await source(repository)
  if (!(await repo.delete(context, contactId))) throw errors.notFound()
  return { id: contactId, deleted: true as const }
}
