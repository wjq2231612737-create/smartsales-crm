import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { CustomerFilters } from '@/components/customers/customer-filters'
import { CustomerForm } from '@/components/customers/customer-form'
import { CustomerHeader } from '@/components/customers/customer-header'
import { CustomerList } from '@/components/customers/customer-list'
import type { Customer } from '@/types/domain'

const push = vi.fn()
const refresh = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh }),
  usePathname: () => '/customers',
}))

const customer: Customer = {
  id: '9d62d90f-23f4-4bff-86ed-342e38f09aaf',
  organizationId: 'org-1',
  ownerId: 'sales-1',
  owner: { id: 'sales-1', fullName: '张伟' },
  name: '未来科技',
  company: '未来科技有限公司',
  email: 'contact@example.com',
  phone: '13800138000',
  source: '转介绍',
  level: 'a',
  status: 'qualified',
  address: null,
  notes: null,
  nextFollowUpAt: '2026-07-18T02:00:00.000Z',
  deletedAt: null,
  createdBy: 'sales-1',
  createdAt: '2026-07-01T00:00:00.000Z',
  updatedAt: '2026-07-01T00:00:00.000Z',
}

describe('customer workspace', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    push.mockReset()
    refresh.mockReset()
  })

  it('renders search input and active filter labels', () => {
    render(<CustomerFilters query={{ q: '未来', status: 'qualified', level: 'a' }} />)

    expect(screen.getByRole('searchbox', { name: '搜索客户' })).toHaveValue('未来')
    expect(screen.getByText('状态：重点跟进')).toBeInTheDocument()
    expect(screen.getByText('等级：A级')).toBeInTheDocument()
  })

  it('renders a helpful empty state', () => {
    render(<CustomerList customers={[]} />)
    expect(screen.getByText('暂无客户')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '新建客户' })).toHaveAttribute('href', '/customers/new')
  })

  it('includes complete mobile card content', () => {
    render(<CustomerList customers={[customer]} />)
    expect(screen.getAllByText('未来科技').length).toBeGreaterThan(0)
    expect(screen.getAllByText('未来科技有限公司').length).toBeGreaterThan(0)
    expect(screen.getAllByText('张伟').length).toBeGreaterThan(0)
    expect(screen.getAllByText('重点跟进').length).toBeGreaterThan(0)
    expect(screen.getAllByText('A级').length).toBeGreaterThan(0)
    expect(screen.getAllByText(/07月18日/).length).toBeGreaterThan(0)
  })

  it('shows field errors before submitting invalid data', async () => {
    const user = userEvent.setup()
    const fetchSpy = vi.spyOn(global, 'fetch')
    render(<CustomerForm mode="create" />)

    await user.clear(screen.getByRole('textbox', { name: /客户名称/ }))
    await user.click(screen.getByRole('button', { name: '创建客户' }))

    expect(await screen.findByText('请输入客户名称')).toBeInTheDocument()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('asks for confirmation and retries a duplicate email creation', async () => {
    const user = userEvent.setup()
    vi.spyOn(global, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: { code: 'CONFLICT', message: '邮箱已存在' } }), { status: 409 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: customer }), { status: 201 }))

    render(<CustomerForm mode="create" initialValues={{ name: '未来科技', email: 'contact@example.com' }} />)
    await user.click(screen.getByRole('button', { name: '创建客户' }))

    expect(await screen.findByRole('heading', { name: '确认重复邮箱' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '确认并创建' }))

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(2))
    expect(vi.mocked(global.fetch).mock.calls[1]?.[0]).toBe('/api/customers?allow_duplicate_email=true')
  })

  it('shows a submitting state while the request is pending', async () => {
    const user = userEvent.setup()
    let resolveRequest!: (response: Response) => void
    vi.spyOn(global, 'fetch').mockReturnValueOnce(new Promise((resolve) => { resolveRequest = resolve }))

    render(<CustomerForm mode="create" initialValues={{ name: '未来科技' }} />)
    await user.click(screen.getByRole('button', { name: '创建客户' }))
    expect(screen.getByRole('button', { name: '正在保存…' })).toBeDisabled()

    resolveRequest(new Response(JSON.stringify({ data: customer }), { status: 201 }))
    await waitFor(() => expect(push).toHaveBeenCalledWith(`/customers/${customer.id}`))
  })

  it('requires explicit delete confirmation', async () => {
    const user = userEvent.setup()
    vi.spyOn(global, 'fetch').mockResolvedValueOnce(new Response(JSON.stringify({ data: { id: customer.id, deleted: true } })))
    render(<CustomerHeader customer={customer} />)

    await user.click(screen.getByRole('button', { name: '删除客户' }))
    expect(await screen.findByRole('heading', { name: '确认删除客户' })).toBeInTheDocument()
    expect(global.fetch).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: '确认删除' }))
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1))
  })
})
