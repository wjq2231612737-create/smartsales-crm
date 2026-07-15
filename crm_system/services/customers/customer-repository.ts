import type { SupabaseClient } from '@supabase/supabase-js'

import type { CustomerQuery } from '@/lib/validation/customers'

export type CustomerScope = {
  organizationId: string
  ownerId?: string
}

export type CustomerRow = {
  id: string
  organization_id: string
  owner_id: string
  name: string
  company: string | null
  email: string | null
  phone: string | null
  source: string | null
  level: 'a' | 'b' | 'c'
  status: 'lead' | 'contacted' | 'qualified' | 'won' | 'lost'
  address: string | null
  notes: string | null
  next_follow_up_at: string | null
  deleted_at: string | null
  created_by: string
  created_at: string
  updated_at: string
  owner?: { id: string; full_name: string } | null
}

type NewCustomerRow = Omit<CustomerRow, 'id' | 'created_at' | 'updated_at'>

export interface CustomerRepository {
  list(scope: CustomerScope, query: CustomerQuery): Promise<{ rows: CustomerRow[]; count: number }>
  find(scope: CustomerScope, id: string): Promise<CustomerRow | null>
  findDuplicateEmail(organizationId: string, email: string, excludeId?: string): Promise<CustomerRow | null>
  ownerExists(organizationId: string, ownerId: string): Promise<boolean>
  create(values: NewCustomerRow): Promise<CustomerRow>
  update(scope: CustomerScope, id: string, values: Partial<CustomerRow>): Promise<CustomerRow | null>
  softDelete(scope: CustomerScope, id: string): Promise<void>
}

function safeSearchTerm(value: string) {
  return value.replace(/[,%_()]/g, ' ').replace(/\s+/g, ' ').trim()
}

export class SupabaseCustomerRepository implements CustomerRepository {
  constructor(private readonly client: SupabaseClient) {}

  async list(scope: CustomerScope, query: CustomerQuery) {
    let request = this.client
      .from('customers')
      .select('*, owner:profiles!customers_owner_id_fkey(id, full_name)', { count: 'exact' })
      .eq('organization_id', scope.organizationId)
      .is('deleted_at', null)

    if (scope.ownerId) request = request.eq('owner_id', scope.ownerId)
    if (query.owner_id) request = request.eq('owner_id', query.owner_id)
    if (query.status) request = request.eq('status', query.status)
    if (query.level) request = request.eq('level', query.level)
    if (query.source) request = request.eq('source', query.source)

    if (query.q) {
      const term = safeSearchTerm(query.q)
      if (term) {
        request = request.or(
          `name.ilike.%${term}%,company.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`,
        )
      }
    }

    const from = (query.page - 1) * query.page_size
    const to = from + query.page_size - 1
    const { data, count, error } = await request
      .order(query.sort_by, { ascending: query.sort_order === 'asc', nullsFirst: false })
      .range(from, to)

    if (error) throw error
    return { rows: (data ?? []) as CustomerRow[], count: count ?? 0 }
  }

  async find(scope: CustomerScope, id: string) {
    let request = this.client
      .from('customers')
      .select('*, owner:profiles!customers_owner_id_fkey(id, full_name)')
      .eq('id', id)
      .eq('organization_id', scope.organizationId)
      .is('deleted_at', null)
    if (scope.ownerId) request = request.eq('owner_id', scope.ownerId)

    const { data, error } = await request.maybeSingle()
    if (error) throw error
    return data as CustomerRow | null
  }

  async findDuplicateEmail(organizationId: string, email: string, excludeId?: string) {
    let request = this.client
      .from('customers')
      .select('*')
      .eq('organization_id', organizationId)
      .is('deleted_at', null)
      .ilike('email', email)
    if (excludeId) request = request.neq('id', excludeId)

    const { data, error } = await request.limit(1).maybeSingle()
    if (error) throw error
    return data as CustomerRow | null
  }

  async ownerExists(organizationId: string, ownerId: string) {
    const { data, error } = await this.client
      .from('profiles')
      .select('id')
      .eq('id', ownerId)
      .eq('organization_id', organizationId)
      .eq('is_active', true)
      .maybeSingle()
    if (error) throw error
    return Boolean(data)
  }

  async create(values: NewCustomerRow) {
    const { data, error } = await this.client.from('customers').insert(values).select('*, owner:profiles!customers_owner_id_fkey(id, full_name)').single()
    if (error) throw error
    return data as CustomerRow
  }

  async update(scope: CustomerScope, id: string, values: Partial<CustomerRow>) {
    let request = this.client
      .from('customers')
      .update(values)
      .eq('id', id)
      .eq('organization_id', scope.organizationId)
      .is('deleted_at', null)
    if (scope.ownerId) request = request.eq('owner_id', scope.ownerId)

    const { data, error } = await request.select('*, owner:profiles!customers_owner_id_fkey(id, full_name)').maybeSingle()
    if (error) throw error
    return data as CustomerRow | null
  }

  async softDelete(_scope: CustomerScope, id: string) {
    const { error } = await this.client.rpc('soft_delete_customer', { customer_id: id })
    if (error) throw error
  }
}
