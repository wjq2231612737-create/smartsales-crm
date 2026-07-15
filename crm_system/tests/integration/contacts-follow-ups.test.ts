import { describe, expect, it } from 'vitest'

import {
  createContact,
  deleteContact,
  listContacts,
  type ContactRepository,
  type ContactRow,
} from '@/services/customers/contact-service'
import {
  createFollowUp,
  listFollowUps,
  updateFollowUp,
  type FollowUpRepository,
  type FollowUpRow,
} from '@/services/customers/follow-up-service'
import { contactCreateSchema } from '@/lib/validation/contacts'
import { followUpCreateSchema } from '@/lib/validation/follow-ups'
import type { AuthContext } from '@/types/domain'

const now = '2026-07-15T08:00:00.000Z'

function context(role: 'sales' | 'manager', userId: string): AuthContext {
  return { userId, organizationId: 'org-1', role, fullName: userId, email: `${userId}@example.com` }
}

class MemoryContactRepository implements ContactRepository {
  contacts: ContactRow[] = []
  customerOwners: Record<string, string> = { 'customer-1': 'sales-1', 'customer-2': 'sales-2' }

  async customerAccessible(ctx: AuthContext, customerId: string) {
    return this.customerOwners[customerId] !== undefined && (ctx.role !== 'sales' || this.customerOwners[customerId] === ctx.userId)
  }
  async list(_ctx: AuthContext, customerId: string) { return this.contacts.filter((item) => item.customer_id === customerId) }
  async find(_ctx: AuthContext, contactId: string) { return this.contacts.find((item) => item.id === contactId) ?? null }
  async create(values: Omit<ContactRow, 'id' | 'created_at' | 'updated_at'>) {
    if (values.is_primary && this.contacts.some((item) => item.customer_id === values.customer_id && item.is_primary)) {
      throw { code: '23505', constraint: 'contacts_one_primary_per_customer' }
    }
    const created = { ...values, id: `contact-${this.contacts.length + 1}`, created_at: now, updated_at: now }
    this.contacts.push(created)
    return created
  }
  async update(_ctx: AuthContext, contactId: string, values: Partial<ContactRow>) {
    const item = this.contacts.find((contact) => contact.id === contactId)
    if (!item) return null
    Object.assign(item, values)
    return item
  }
  async delete(_ctx: AuthContext, contactId: string) {
    const index = this.contacts.findIndex((item) => item.id === contactId)
    if (index < 0) return false
    this.contacts.splice(index, 1)
    return true
  }
}

class MemoryFollowUpRepository implements FollowUpRepository {
  followUps: FollowUpRow[] = []
  customerOwners: Record<string, string> = { 'customer-1': 'sales-1', 'customer-2': 'sales-2' }
  customerNextFollowUp: string | null = null

  async customerAccessible(ctx: AuthContext, customerId: string) {
    return this.customerOwners[customerId] !== undefined && (ctx.role !== 'sales' || this.customerOwners[customerId] === ctx.userId)
  }
  async list(_ctx: AuthContext, customerId: string) { return this.followUps.filter((item) => item.customer_id === customerId) }
  async find(_ctx: AuthContext, followUpId: string) { return this.followUps.find((item) => item.id === followUpId) ?? null }
  async createViaRpc(ctx: AuthContext, customerId: string, input: Parameters<FollowUpRepository['createViaRpc']>[2]) {
    const created: FollowUpRow = {
      id: `follow-${this.followUps.length + 1}`,
      organization_id: ctx.organizationId,
      customer_id: customerId,
      created_by: ctx.userId,
      follow_up_type: input.follow_up_type,
      occurred_at: input.occurred_at,
      content: input.content,
      result: input.result,
      next_action: input.next_action,
      next_follow_up_at: input.next_follow_up_at,
      created_at: now,
      updated_at: now,
      author: { id: ctx.userId, full_name: ctx.fullName },
    }
    this.followUps.push(created)
    if (input.sync_customer_next_follow_up && input.next_follow_up_at) this.customerNextFollowUp = input.next_follow_up_at
    return created
  }
  async update(_ctx: AuthContext, id: string, values: Partial<FollowUpRow>) {
    const item = this.followUps.find((followUp) => followUp.id === id)
    if (!item) return null
    Object.assign(item, values)
    return item
  }
  async updateCustomerNextFollowUp(_ctx: AuthContext, _customerId: string, value: string) { this.customerNextFollowUp = value }
  async delete(_ctx: AuthContext, id: string) {
    const index = this.followUps.findIndex((item) => item.id === id)
    if (index < 0) return false
    this.followUps.splice(index, 1)
    return true
  }
}

const primaryContact = contactCreateSchema.parse({ name: '王总', is_primary: true })
const followUpInput = followUpCreateSchema.parse({
  follow_up_type: 'meeting',
  occurred_at: '2026-07-15T08:00:00.000Z',
  content: '完成产品演示',
  result: '客户认可核心方案',
  next_action: '发送正式报价',
  next_follow_up_at: '2026-07-18T02:00:00.000Z',
  sync_customer_next_follow_up: true,
})

describe('contacts and follow up timeline', () => {
  it('allows only one primary contact for each customer', async () => {
    const repository = new MemoryContactRepository()
    await createContact(context('sales', 'sales-1'), 'customer-1', primaryContact, repository)

    await expect(
      createContact(context('sales', 'sales-1'), 'customer-1', { ...primaryContact, name: '李总' }, repository),
    ).rejects.toMatchObject({ code: 'CONFLICT', status: 409 })
  })

  it('does not automatically promote another contact after deleting the primary', async () => {
    const repository = new MemoryContactRepository()
    const primary = await createContact(context('sales', 'sales-1'), 'customer-1', primaryContact, repository)
    await createContact(context('sales', 'sales-1'), 'customer-1', { ...primaryContact, name: '李总', is_primary: false }, repository)

    await deleteContact(context('sales', 'sales-1'), primary.id, repository)
    const remaining = await listContacts(context('sales', 'sales-1'), 'customer-1', repository)
    expect(remaining).toHaveLength(1)
    expect(remaining[0]?.isPrimary).toBe(false)
  })

  it('hides customer contacts from a different sales owner', async () => {
    const repository = new MemoryContactRepository()
    await expect(
      listContacts(context('sales', 'sales-1'), 'customer-2', repository),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' })
  })

  it('sorts follow ups by occurred time descending', async () => {
    const repository = new MemoryFollowUpRepository()
    repository.followUps = [
      { ...(await repository.createViaRpc(context('sales', 'sales-1'), 'customer-1', followUpInput)), id: 'older', occurred_at: '2026-07-10T08:00:00.000Z' },
      { ...(await repository.createViaRpc(context('sales', 'sales-1'), 'customer-1', followUpInput)), id: 'newer', occurred_at: '2026-07-15T08:00:00.000Z' },
    ]
    const items = await listFollowUps(context('sales', 'sales-1'), 'customer-1', repository)
    expect(items.map((item) => item.id)).toEqual(['newer', 'older'])
  })

  it('lets sales users edit only follow ups they authored', async () => {
    const repository = new MemoryFollowUpRepository()
    const own = await repository.createViaRpc(context('sales', 'sales-1'), 'customer-1', followUpInput)
    const other = { ...own, id: 'other', created_by: 'sales-2' }
    repository.followUps.push(other)

    await expect(updateFollowUp(context('sales', 'sales-1'), own.id, { content: '更新内容' }, repository)).resolves.toMatchObject({ content: '更新内容' })
    await expect(updateFollowUp(context('sales', 'sales-1'), other.id, { content: '越权修改' }, repository)).rejects.toMatchObject({ code: 'FORBIDDEN' })
    await expect(updateFollowUp(context('manager', 'manager-1'), other.id, { content: '经理修订' }, repository)).resolves.toMatchObject({ content: '经理修订' })
  })

  it('creates a follow up and synchronizes the customer next follow up time', async () => {
    const repository = new MemoryFollowUpRepository()
    const created = await createFollowUp(context('sales', 'sales-1'), 'customer-1', followUpInput, repository)

    expect(created.content).toBe('完成产品演示')
    expect(repository.customerNextFollowUp).toBe('2026-07-18T02:00:00.000Z')
  })
})
