import type { AppRole, AuthContext } from '@/types/domain'

export function canManageTeam(role: AppRole) {
  return role === 'admin'
}

export function canViewTeamMetrics(role: AppRole) {
  return role === 'admin' || role === 'manager'
}

export function canViewActivity(role: AppRole) {
  return role === 'admin'
}

export function canViewTeamTasks(role: AppRole) {
  return role === 'admin' || role === 'manager'
}

export function canTransferOwnership(role: AppRole) {
  return role === 'admin' || role === 'manager'
}

export function canAccessOwnedResource(context: AuthContext, ownerId: string) {
  return context.role !== 'sales' || context.userId === ownerId
}

export function canEditFollowUp(context: AuthContext, authorId: string) {
  return context.role !== 'sales' || context.userId === authorId
}
