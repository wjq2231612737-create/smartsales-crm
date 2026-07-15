import type { SupabaseClient } from '@supabase/supabase-js'

import { errors } from '@/lib/errors/app-error'
import { assertRole } from '@/lib/permissions/guards'
import { createAdminClient } from '@/lib/supabase/admin'
import { createServerClient } from '@/lib/supabase/server'
import type { MemberCreateInput, MemberUpdateInput } from '@/lib/validation/team'
import type { AppRole, AuthContext, Profile } from '@/types/domain'

export type MemberRow = { id: string; organization_id: string; full_name: string; email: string; role: AppRole; is_active: boolean; must_change_password: boolean; created_at: string; updated_at: string }
export interface TeamRepository {
  list(organizationId: string): Promise<MemberRow[]>
  createAuthUser(email: string, password: string, fullName: string): Promise<string>
  deleteAuthUser(id: string): Promise<void>
  createProfile(values: Omit<MemberRow, 'created_at' | 'updated_at'>): Promise<MemberRow>
  updateProfile(id: string, values: { full_name?: string; role?: AppRole; is_active?: boolean }): Promise<MemberRow | null>
}

class SupabaseTeamRepository implements TeamRepository {
  constructor(private userClient: SupabaseClient, private adminClient: SupabaseClient) {}
  async list(organizationId: string) { const { data, error } = await this.userClient.from('profiles').select('*').eq('organization_id', organizationId).order('created_at'); if (error) throw error; return (data ?? []) as MemberRow[] }
  async createAuthUser(email: string, password: string, fullName: string) { const { data, error } = await this.adminClient.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: fullName } }); if (error) throw error; return data.user.id }
  async deleteAuthUser(id: string) { const { error } = await this.adminClient.auth.admin.deleteUser(id); if (error) throw error }
  async createProfile(values: Omit<MemberRow, 'created_at' | 'updated_at'>) { const { data, error } = await this.adminClient.from('profiles').insert(values).select('*').single(); if (error) throw error; return data as MemberRow }
  async updateProfile(id: string, values: { full_name?: string; role?: AppRole; is_active?: boolean }) { const { data, error } = await this.userClient.rpc('admin_update_profile', { profile_id: id, new_full_name: values.full_name ?? null, new_role: values.role ?? null, new_is_active: values.is_active ?? null }); if (error) { if (error.code === 'P0002') return null; throw error } return data as MemberRow }
}

function map(row: MemberRow): Profile { return { id: row.id, organizationId: row.organization_id, fullName: row.full_name, email: row.email, role: row.role, isActive: row.is_active, mustChangePassword: row.must_change_password, createdAt: row.created_at, updatedAt: row.updated_at } }
async function source(repository?: TeamRepository) { return repository ?? new SupabaseTeamRepository(await createServerClient(), createAdminClient()) }

export async function listMembers(context: AuthContext, repository?: TeamRepository) { assertRole(context, ['admin', 'manager']); return (await (await source(repository)).list(context.organizationId)).map(map) }

export async function createMember(context: AuthContext, input: MemberCreateInput, repository?: TeamRepository) {
  assertRole(context, ['admin']); const repo = await source(repository); let userId: string | null = null
  try {
    userId = await repo.createAuthUser(input.email, input.initial_password, input.full_name)
    const member = await repo.createProfile({ id: userId, organization_id: context.organizationId, full_name: input.full_name, email: input.email, role: input.role, is_active: true, must_change_password: true })
    return { member: map(member), initialPassword: input.initial_password }
  } catch (error) { if (userId) await repo.deleteAuthUser(userId).catch(() => undefined); throw error }
}

export async function updateMember(context: AuthContext, id: string, input: MemberUpdateInput, repository?: TeamRepository) {
  assertRole(context, ['admin'])
  if (id === context.userId && (input.is_active === false || (input.role && input.role !== 'admin'))) throw errors.conflict('不能移除自己的管理员权限')
  const updated = await (await source(repository)).updateProfile(id, { ...(input.full_name !== undefined ? { full_name: input.full_name } : {}), ...(input.role !== undefined ? { role: input.role } : {}), ...(input.is_active !== undefined ? { is_active: input.is_active } : {}) })
  if (!updated) throw errors.notFound(); return map(updated)
}
