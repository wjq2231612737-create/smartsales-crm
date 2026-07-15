import { errors } from '@/lib/errors/app-error'
import type { AppRole, AuthContext } from '@/types/domain'

export function assertRole(context: AuthContext, roles: readonly AppRole[]) {
  if (!roles.includes(context.role)) {
    throw errors.forbidden()
  }
}

export function assertOrganization(context: AuthContext, organizationId: string) {
  if (context.organizationId !== organizationId) {
    throw errors.notFound()
  }
}

export function assertOwnerAccess(context: AuthContext, ownerId: string) {
  if (context.role === 'sales' && context.userId !== ownerId) {
    throw errors.notFound()
  }
}

export function assertAuthorAccess(context: AuthContext, authorId: string) {
  if (context.role === 'sales' && context.userId !== authorId) {
    throw errors.forbidden()
  }
}
