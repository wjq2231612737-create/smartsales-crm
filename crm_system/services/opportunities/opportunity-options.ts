import { createServerClient } from '@/lib/supabase/server'
import type { AuthContext } from '@/types/domain'

export async function loadOpportunityOptions(context: AuthContext) {
  const client = await createServerClient()
  let customerRequest = client.from('customers').select('id, name').eq('organization_id', context.organizationId).is('deleted_at', null)
  if (context.role === 'sales') customerRequest = customerRequest.eq('owner_id', context.userId)
  const [{ data: customers, error: customerError }, { data: profiles, error: profileError }] = await Promise.all([
    customerRequest.order('name'),
    client.from('profiles').select('id, full_name').eq('organization_id', context.organizationId).eq('is_active', true).order('full_name'),
  ])
  if (customerError) throw customerError
  if (profileError) throw profileError
  return {
    customers: (customers ?? []).map((item) => ({ id: item.id, name: item.name })),
    owners: (profiles ?? []).map((item) => ({ id: item.id, fullName: item.full_name })),
  }
}
