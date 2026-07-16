import { createServerClient } from '@/lib/supabase/server'
import type { AuthContext } from '@/types/domain'

export type OwnerOption = { id: string; fullName: string }

export async function listAssignableOwners(context: AuthContext): Promise<OwnerOption[]> {
  if (context.role === 'sales') {
    return [{ id: context.userId, fullName: context.fullName }]
  }

  const client = await createServerClient()
  const { data, error } = await client
    .from('profiles')
    .select('id, full_name')
    .eq('organization_id', context.organizationId)
    .eq('is_active', true)
    .order('full_name')

  if (error) throw error
  return (data ?? []).map((profile) => ({ id: profile.id, fullName: profile.full_name }))
}
