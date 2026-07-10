import { describe, expect, it } from 'vitest'

import { createMember, listMembers, updateMember, type MemberRow, type TeamRepository } from '@/services/team/team-service'
import { listActivity, type ActivityRepository } from '@/services/activity/activity-service'
import type { ActivityLog, AuthContext } from '@/types/domain'

function context(role: 'admin' | 'manager' | 'sales'): AuthContext { return { userId: `${role}-1`, organizationId: 'org-1', role, fullName: role, email: `${role}@example.com` } }
const member: MemberRow = { id: 'sales-1', organization_id: 'org-1', full_name: '销售一', email: 'sales@example.com', role: 'sales', is_active: true, must_change_password: true, created_at: '2026-07-01T00:00:00Z', updated_at: '2026-07-01T00:00:00Z' }

class MemoryTeamRepository implements TeamRepository {
  members = [member]
  audit: string[] = []
  async list() { return this.members }
  async createAuthUser() { return 'new-user' }
  async deleteAuthUser() {}
  async createProfile(values: Omit<MemberRow, 'created_at' | 'updated_at'>) { const created = { ...values, created_at: '2026-07-15T00:00:00Z', updated_at: '2026-07-15T00:00:00Z' }; this.members.push(created); return created }
  async updateProfile(id: string, values: { full_name?: string; role?: MemberRow['role']; is_active?: boolean }) { const target = this.members.find((item) => item.id === id); if (!target) return null; if (values.role && values.role !== target.role) this.audit.push(`role:${target.role}->${values.role}`); if (values.is_active !== undefined && values.is_active !== target.is_active) this.audit.push(`active:${target.is_active}->${values.is_active}`); Object.assign(target, values); return target }
}

class MemoryActivityRepository implements ActivityRepository {
  async list(): Promise<ActivityLog[]> { return [{ id: 1, organizationId: 'org-1', actorId: 'admin-1', entityType: 'profiles', entityId: 'sales-1', action: 'update', metadata: { role: { from: 'sales', to: 'manager' } }, createdAt: '2026-07-15T00:00:00Z' }] }
}

describe('team management and activity authorization', () => {
  it('allows admins to create members and returns the initial password once', async () => {
    const repository = new MemoryTeamRepository()
    const result = await createMember(context('admin'), { full_name: '新销售', email: 'new@example.com', role: 'sales', initial_password: 'Secret123!' }, repository)
    expect(result.member).toMatchObject({ id: 'new-user', fullName: '新销售', role: 'sales' })
    expect(result.initialPassword).toBe('Secret123!')
  })
  it('allows managers to read team members but blocks writes and blocks sales reads', async () => {
    const repository = new MemoryTeamRepository()
    await expect(listMembers(context('manager'), repository)).resolves.toHaveLength(1)
    await expect(listMembers(context('sales'), repository)).rejects.toMatchObject({ code: 'FORBIDDEN' })
    await expect(updateMember(context('manager'), 'sales-1', { role: 'manager', reason: null }, repository)).rejects.toMatchObject({ code: 'FORBIDDEN' })
  })
  it('updates roles, deactivates and reactivates accounts with audit changes', async () => {
    const repository = new MemoryTeamRepository(); const admin = context('admin')
    await updateMember(admin, 'sales-1', { role: 'manager', reason: '晋升' }, repository)
    await updateMember(admin, 'sales-1', { is_active: false, reason: '离职' }, repository)
    await updateMember(admin, 'sales-1', { is_active: true, reason: '返聘' }, repository)
    expect(repository.audit).toEqual(['role:sales->manager', 'active:true->false', 'active:false->true'])
  })
  it('allows only admins to read activity logs', async () => {
    const repository = new MemoryActivityRepository()
    await expect(listActivity(context('admin'), {}, repository)).resolves.toMatchObject({ items: [{ action: 'update' }] })
    await expect(listActivity(context('manager'), {}, repository)).rejects.toMatchObject({ code: 'FORBIDDEN' })
    await expect(listActivity(context('sales'), {}, repository)).rejects.toMatchObject({ code: 'FORBIDDEN' })
  })
})
