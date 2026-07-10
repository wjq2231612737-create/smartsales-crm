import { describe, expect, it } from 'vitest'

import { mapError } from '@/lib/errors/map-error'
import {
  createCustomer,
  getCustomer,
  listCustomers,
  softDeleteCustomer,
  updateCustomer,
} from '@/services/customers/customer-service'
import type {
  CustomerRepository,
  CustomerRow,
  CustomerScope,
} from '@/services/customers/customer-repository'
import type { AuthContext } from '@/types/domain'
import { customerCreateSchema, customerQuerySchema } from '@/lib/validation/customers'

const now = '2026-07-15T00:00:00.000Z'

function row(id: string, ownerId: string, email: string): CustomerRow {
  return {
    id,
    organization_id: 'org-1',
    owner_id: ownerId,
    name: `客户 ${id}`,
    company: null,
    email,
    phone: null,
    source: '转介绍',
    level: 'a',
    status: 'lead',
    address: null,
    notes: null,
    next_follow_up_at: null,
    deleted_at: null,
    created_by: ownerId,
    created_at: now,
    updated_at: now,
  }
}

class MemoryCustomerRepository implements CustomerRepository {
  rows = [row('c-1', 'sales-1', 'one@example.com'), row('c-2', 'sales-2', 'two@example.com')]

  async list(scope: CustomerScope, query: Parameters<CustomerRepository['list']>[1]) {
    let matches = this.rows.filter(
      (item) =>
        item.organization_id === scope.organizationId &&
        !item.deleted_at &&
        (!scope.ownerId || item.owner_id === scope.ownerId),
    )
    if (query.status) matches = matches.filter((item) => item.status === query.status)
    if (query.level) matches = matches.filter((item) => item.level === query.level)
    if (query.owner_id) matches = matches.filter((item) => item.owner_id === query.owner_id)
    if (query.q) matches = matches.filter((item) => item.name.includes(query.q!))
    const start = (query.page - 1) * query.page_size
    return { rows: matches.slice(start, start + query.page_size), count: matches.length }
  }

  async find(scope: CustomerScope, id: string) {
    return this.rows.find(
      (item) =>
        item.id === id &&
        item.organization_id === scope.organizationId &&
        !item.deleted_at &&
        (!scope.ownerId || item.owner_id === scope.ownerId),
    ) ?? null
  }

  async findDuplicateEmail(organizationId: string, email: string, excludeId?: string) {
    return this.rows.find(
      (item) =>
        item.organization_id === organizationId &&
        item.email?.toLowerCase() === email.toLowerCase() &&
        item.id !== excludeId &&
        !item.deleted_at,
    ) ?? null
  }

  async ownerExists(organizationId: string, ownerId: string) {
    return organizationId === 'org-1' && ['sales-1', 'sales-2', 'manager-1'].includes(ownerId)
  }

  async create(values: Omit<CustomerRow, 'id' | 'created_at' | 'updated_at'>) {
    const created = { ...values, id: `c-${this.rows.length + 1}`, created_at: now, updated_at: now }
    this.rows.push(created)
    return created
  }

  async update(scope: CustomerScope, id: string, values: Partial<CustomerRow>) {
    const existing = await this.find(scope, id)
    if (!existing) return null
    Object.assign(existing, values, { updated_at: now })
    return existing.deleted_at ? null : existing
  }

  async softDelete(scope: CustomerScope, id: string) {
    const existing = await this.find(scope, id)
    if (!existing) return
    existing.deleted_at = now
    existing.updated_at = now
  }
}

function context(role: 'sales' | 'manager', userId: string): AuthContext {
  return { userId, organizationId: 'org-1', role, fullName: userId, email: `${userId}@example.com` }
}

const validInput = customerCreateSchema.parse({
  name: '新客户',
  email: 'new@example.com',
  level: 'b',
  status: 'contacted',
})

describe('customer service API contract', () => {
  it('scopes sales lists to their ownership and paginates on the server', async () => {
    const repository = new MemoryCustomerRepository()
    const query = customerQuerySchema.parse({ page: 1, page_size: 1 })

    const result = await listCustomers(context('sales', 'sales-1'), query, repository)

    expect(result.items.map((item) => item.id)).toEqual(['c-1'])
    expect(result.meta).toEqual({ page: 1, page_size: 1, total: 1 })
  })

  it('lets managers list customers across owners in their organization', async () => {
    const repository = new MemoryCustomerRepository()
    const result = await listCustomers(
      context('manager', 'manager-1'),
      customerQuerySchema.parse({}),
      repository,
    )

    expect(result.meta.total).toBe(2)
  })

  it('rejects non whitelisted query values', () => {
    expect(() => customerQuerySchema.parse({ sort_by: 'name', page_size: 500 })).toThrow()
  })

  it('requires explicit confirmation before creating a duplicate email', async () => {
    const repository = new MemoryCustomerRepository()
    const duplicateInput = { ...validInput, email: 'one@example.com' }

    await expect(
      createCustomer(context('manager', 'manager-1'), duplicateInput, false, repository),
    ).rejects.toMatchObject({ code: 'CONFLICT', status: 409, fields: { email: expect.any(String) } })

    await expect(
      createCustomer(context('manager', 'manager-1'), duplicateInput, true, repository),
    ).resolves.toMatchObject({ email: 'one@example.com' })
  })

  it('edits authorized customers and transfers ownership as a manager', async () => {
    const repository = new MemoryCustomerRepository()
    const updated = await updateCustomer(
      context('manager', 'manager-1'),
      'c-1',
      { name: '重点客户', owner_id: 'sales-2' },
      repository,
    )

    expect(updated).toMatchObject({ name: '重点客户', ownerId: 'sales-2' })
  })

  it('prevents sales users from transferring ownership', async () => {
    const repository = new MemoryCustomerRepository()

    await expect(
      updateCustomer(
        context('sales', 'sales-1'),
        'c-1',
        { owner_id: 'sales-2' },
        repository,
      ),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' })
  })

  it('soft deletes a customer and then hides it from reads', async () => {
    const repository = new MemoryCustomerRepository()
    await softDeleteCustomer(context('manager', 'manager-1'), 'c-1', repository)

    await expect(
      getCustomer(context('manager', 'manager-1'), 'c-1', repository),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' })
  })

  it('maps customer validation failures to the unified field error response', () => {
    try {
      customerCreateSchema.parse({ name: '', email: 'invalid' })
      throw new Error('expected validation error')
    } catch (error) {
      const mapped = mapError(error, 'request-1')
      expect(mapped.status).toBe(400)
      expect(mapped.body.error).toMatchObject({
        code: 'VALIDATION_ERROR',
        request_id: 'request-1',
        fields: { name: expect.any(String), email: expect.any(String) },
      })
    }
  })
})
