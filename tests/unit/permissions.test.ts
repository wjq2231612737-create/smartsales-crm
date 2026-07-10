import { describe, expect, it } from 'vitest'

import {
  canAccessOwnedResource,
  canEditFollowUp,
  canManageTeam,
  canViewActivity,
  canViewTeamMetrics,
  canViewTeamTasks,
} from '@/lib/permissions/capabilities'
import { assertRole } from '@/lib/permissions/guards'
import type { AppRole, AuthContext } from '@/types/domain'

function context(role: AppRole, userId = `${role}-1`): AuthContext {
  return {
    userId,
    organizationId: 'org-1',
    role,
    fullName: role,
    email: `${role}@example.com`,
  }
}

describe('role capability matrix', () => {
  it.each([
    ['admin', true, true, true, true],
    ['manager', false, true, false, true],
    ['sales', false, false, false, false],
  ] as const)(
    '%s has the expected team, metric, activity and team task permissions',
    (role, manageTeam, teamMetrics, activity, teamTasks) => {
      expect(canManageTeam(role)).toBe(manageTeam)
      expect(canViewTeamMetrics(role)).toBe(teamMetrics)
      expect(canViewActivity(role)).toBe(activity)
      expect(canViewTeamTasks(role)).toBe(teamTasks)
    },
  )

  it('allows managers and admins to access any owner in their organization', () => {
    expect(canAccessOwnedResource(context('admin'), 'sales-2')).toBe(true)
    expect(canAccessOwnedResource(context('manager'), 'sales-2')).toBe(true)
  })

  it('limits sales users to their own resources', () => {
    expect(canAccessOwnedResource(context('sales'), 'sales-1')).toBe(true)
    expect(canAccessOwnedResource(context('sales'), 'sales-2')).toBe(false)
  })

  it('allows sales users to edit only follow ups they authored', () => {
    expect(canEditFollowUp(context('sales'), 'sales-1')).toBe(true)
    expect(canEditFollowUp(context('sales'), 'sales-2')).toBe(false)
    expect(canEditFollowUp(context('manager'), 'sales-2')).toBe(true)
  })

  it('throws a forbidden error when a role is not accepted', () => {
    expect(() => assertRole(context('sales'), ['admin', 'manager'])).toThrowError(
      expect.objectContaining({ code: 'FORBIDDEN', status: 403 }),
    )
    expect(() => assertRole(context('manager'), ['admin', 'manager'])).not.toThrow()
  })
})
