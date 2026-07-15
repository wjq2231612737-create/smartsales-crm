import type { Customer } from '@/types/domain'

import type { CustomerRow } from './customer-repository'

export function toCustomer(row: CustomerRow): Customer {
  return {
    id: row.id,
    organizationId: row.organization_id,
    ownerId: row.owner_id,
    ...(row.owner ? { owner: { id: row.owner.id, fullName: row.owner.full_name } } : {}),
    name: row.name,
    company: row.company,
    email: row.email,
    phone: row.phone,
    source: row.source,
    level: row.level,
    status: row.status,
    address: row.address,
    notes: row.notes,
    nextFollowUpAt: row.next_follow_up_at,
    deletedAt: row.deleted_at,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}
