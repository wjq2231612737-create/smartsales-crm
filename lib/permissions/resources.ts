import type { SupabaseClient } from '@supabase/supabase-js'

import { AppError, errors } from '@/lib/errors/app-error'
import type { AuthContext } from '@/types/domain'

export type AuthorizedCustomerRow = {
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
}

export async function loadAuthorizedCustomer(
  client: SupabaseClient,
  context: AuthContext,
  customerId: string,
): Promise<AuthorizedCustomerRow> {
  let query = client
    .from('customers')
    .select('*')
    .eq('id', customerId)
    .eq('organization_id', context.organizationId)
    .is('deleted_at', null)

  if (context.role === 'sales') {
    query = query.eq('owner_id', context.userId)
  }

  const { data, error } = await query.maybeSingle()

  if (error) {
    throw new AppError('INTERNAL_ERROR', '客户读取失败，请稍后重试', 500)
  }

  if (!data) {
    throw errors.notFound()
  }

  return data as AuthorizedCustomerRow
}
