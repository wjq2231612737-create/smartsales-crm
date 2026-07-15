import { createServerClient } from '@/lib/supabase/server'
import type { AuthContext } from '@/types/domain'

export async function loadTaskOptions(context: AuthContext) {
  const client = await createServerClient()
  const [{ data: profiles, error: profileError }, { data: customers, error: customerError }] = await Promise.all([
    client.from('profiles').select('id, full_name').eq('organization_id', context.organizationId).eq('is_active', true).order('full_name'),
    client.from('customers').select('id, name').eq('organization_id', context.organizationId).is('deleted_at', null).order('name'),
  ])
  if (profileError) throw profileError; if (customerError) throw customerError
  return { assignees: (profiles ?? []).map((item) => ({ id: item.id, fullName: item.full_name })), customers: (customers ?? []).map((item) => ({ id: item.id, name: item.name })) }
}
