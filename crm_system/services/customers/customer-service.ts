import { errors } from '@/lib/errors/app-error'
import { canTransferOwnership } from '@/lib/permissions/capabilities'
import { createServerClient } from '@/lib/supabase/server'
import type {
  CustomerCreateInput,
  CustomerQuery,
  CustomerUpdateInput,
} from '@/lib/validation/customers'
import type { AuthContext } from '@/types/domain'

import { toCustomer } from './customer-mappers'
import {
  SupabaseCustomerRepository,
  type CustomerRepository,
  type CustomerRow,
  type CustomerScope,
} from './customer-repository'

function scopeFor(context: AuthContext): CustomerScope {
  return {
    organizationId: context.organizationId,
    ...(context.role === 'sales' ? { ownerId: context.userId } : {}),
  }
}

async function repositoryOrDefault(repository?: CustomerRepository) {
  if (repository) return repository
  return new SupabaseCustomerRepository(await createServerClient())
}

async function validateOwner(
  context: AuthContext,
  ownerId: string,
  repository: CustomerRepository,
) {
  if (!(await repository.ownerExists(context.organizationId, ownerId))) {
    throw errors.notFound('负责人不存在或不可用')
  }
}

export async function listCustomers(
  context: AuthContext,
  query: CustomerQuery,
  repository?: CustomerRepository,
) {
  const source = await repositoryOrDefault(repository)
  const { rows, count } = await source.list(scopeFor(context), query)

  return {
    items: rows.map(toCustomer),
    meta: { page: query.page, page_size: query.page_size, total: count },
  }
}

export async function createCustomer(
  context: AuthContext,
  input: CustomerCreateInput,
  allowDuplicateEmail: boolean,
  repository?: CustomerRepository,
) {
  const source = await repositoryOrDefault(repository)
  const requestedOwnerId = input.owner_id ?? context.userId

  if (context.role === 'sales' && requestedOwnerId !== context.userId) {
    throw errors.forbidden()
  }

  await validateOwner(context, requestedOwnerId, source)

  if (input.email && !allowDuplicateEmail) {
    const duplicate = await source.findDuplicateEmail(context.organizationId, input.email)
    if (duplicate) {
      throw errors.conflict('该邮箱已关联其他客户，请确认后继续', {
        email: '邮箱已存在，确认客户并非重复记录后可继续创建',
      })
    }
  }

  const created = await source.create({
    organization_id: context.organizationId,
    owner_id: requestedOwnerId,
    name: input.name,
    company: input.company,
    email: input.email,
    phone: input.phone,
    source: input.source,
    level: input.level,
    status: input.status,
    address: input.address,
    notes: input.notes,
    next_follow_up_at: input.next_follow_up_at,
    deleted_at: null,
    created_by: context.userId,
  })

  return toCustomer(created)
}

export async function getCustomer(
  context: AuthContext,
  customerId: string,
  repository?: CustomerRepository,
) {
  const source = await repositoryOrDefault(repository)
  const customer = await source.find(scopeFor(context), customerId)
  if (!customer) throw errors.notFound()
  return toCustomer(customer)
}

function updateValues(input: CustomerUpdateInput): Partial<CustomerRow> {
  const values: Partial<CustomerRow> = {}
  const fields = [
    'name',
    'company',
    'email',
    'phone',
    'source',
    'level',
    'status',
    'address',
    'notes',
    'next_follow_up_at',
  ] as const
  fields.forEach((field) => {
    if (input[field] !== undefined) {
      Object.assign(values, { [field]: input[field] })
    }
  })
  if (input.owner_id !== undefined) values.owner_id = input.owner_id
  return values
}

export async function updateCustomer(
  context: AuthContext,
  customerId: string,
  input: CustomerUpdateInput,
  repository?: CustomerRepository,
) {
  const source = await repositoryOrDefault(repository)
  const scope = scopeFor(context)
  const existing = await source.find(scope, customerId)
  if (!existing) throw errors.notFound()

  if (input.owner_id && input.owner_id !== existing.owner_id) {
    if (!canTransferOwnership(context.role)) throw errors.forbidden()
    await validateOwner(context, input.owner_id, source)
  }

  if (input.email && input.email.toLowerCase() !== existing.email?.toLowerCase()) {
    const duplicate = await source.findDuplicateEmail(context.organizationId, input.email, customerId)
    if (duplicate) {
      throw errors.conflict('该邮箱已关联其他客户', { email: '邮箱已存在' })
    }
  }

  const updated = await source.update(scope, customerId, updateValues(input))
  if (!updated) throw errors.notFound()
  return toCustomer(updated)
}

export async function softDeleteCustomer(
  context: AuthContext,
  customerId: string,
  repository?: CustomerRepository,
) {
  const source = await repositoryOrDefault(repository)
  const updated = await source.update(scopeFor(context), customerId, {
    deleted_at: new Date().toISOString(),
  })
  if (!updated) throw errors.notFound()
  return { id: customerId, deleted: true as const }
}
