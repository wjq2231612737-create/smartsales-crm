import { describe, expect, it, vi } from 'vitest'

import { loadAuthorizedCustomer } from '@/lib/permissions/resources'
import type { AuthContext } from '@/types/domain'

const customer = {
  id: 'customer-2',
  organization_id: 'org-1',
  owner_id: 'sales-2',
  name: '未来科技',
  company: '未来科技有限公司',
  email: 'contact@example.com',
  phone: null,
  source: '转介绍',
  level: 'a',
  status: 'qualified',
  address: null,
  notes: null,
  next_follow_up_at: null,
  deleted_at: null,
  created_by: 'sales-2',
  created_at: '2026-07-01T00:00:00.000Z',
  updated_at: '2026-07-01T00:00:00.000Z',
}

function authContext(role: 'sales' | 'manager', userId: string): AuthContext {
  return {
    userId,
    organizationId: 'org-1',
    role,
    fullName: userId,
    email: `${userId}@example.com`,
  }
}

function createFilteringClient() {
  const filters: Record<string, unknown> = {}
  const builder = {
    select: vi.fn(() => builder),
    eq: vi.fn((column: string, value: unknown) => {
      filters[column] = value
      return builder
    }),
    is: vi.fn((column: string, value: unknown) => {
      filters[column] = value
      return builder
    }),
    maybeSingle: vi.fn(async () => {
      const visible = Object.entries(filters).every(([key, value]) =>
        Object.prototype.hasOwnProperty.call(customer, key)
          ? customer[key as keyof typeof customer] === value
          : true,
      )
      return { data: visible ? customer : null, error: null }
    }),
  }

  return { from: vi.fn(() => builder), filters }
}

describe('authorized customer loading', () => {
  it('hides another sales owner customer behind a not found error', async () => {
    const client = createFilteringClient()

    await expect(
      loadAuthorizedCustomer(client as never, authContext('sales', 'sales-1'), customer.id),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', status: 404 })
    expect(client.filters).toMatchObject({
      organization_id: 'org-1',
      owner_id: 'sales-1',
      deleted_at: null,
    })
  })

  it('allows a manager to read both owners in the organization', async () => {
    const client = createFilteringClient()

    await expect(
      loadAuthorizedCustomer(client as never, authContext('manager', 'manager-1'), customer.id),
    ).resolves.toEqual(customer)
    expect(client.filters).not.toHaveProperty('owner_id')
  })

  it('hides records from another organization', async () => {
    const client = createFilteringClient()

    await expect(
      loadAuthorizedCustomer(client as never, { ...authContext('manager', 'manager-1'), organizationId: 'org-2' }, customer.id),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' })
  })
})
