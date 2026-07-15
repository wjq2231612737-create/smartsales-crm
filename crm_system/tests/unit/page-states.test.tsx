import { fireEvent, render, screen } from '@testing-library/react'
import { AlertCircle, Plus } from 'lucide-react'
import { describe, expect, it, vi } from 'vitest'

import DashboardLoading from '@/app/(dashboard)/loading'
import GlobalError from '@/app/global-error'
import NotFound from '@/app/not-found'
import { AppShell } from '@/components/layout/app-shell'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'

describe('global page states', () => {
  it('renders a secure resource not found message without revealing resource details', () => {
    render(<NotFound />)

    expect(screen.getByRole('heading', { name: '页面未找到' })).toBeInTheDocument()
    expect(screen.getByText(/无权访问/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '返回工作台' })).toHaveAttribute('href', '/dashboard')
    expect(screen.queryByText(/数据库|客户编号|堆栈/)).not.toBeInTheDocument()
  })

  it('shows a request reference and invokes the retry action', () => {
    const retry = vi.fn()
    render(
      <ErrorState
        title="客户数据加载失败"
        description="请检查网络连接后重试。"
        requestId="request-20260715"
        onRetry={retry}
      />,
    )

    expect(screen.getByText('请求编号：request-20260715')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '重新加载' }))
    expect(retry).toHaveBeenCalledTimes(1)
  })

  it('keeps the global error free of stack traces and supports recovery', () => {
    const reset = vi.fn()
    const error = Object.assign(new Error('private stack detail'), { digest: 'digest-123' })
    render(<GlobalError error={error} reset={reset} />)

    expect(screen.getByRole('heading', { name: '系统暂时无法响应' })).toBeInTheDocument()
    expect(screen.getByText('请求编号：digest-123')).toBeInTheDocument()
    expect(screen.queryByText('private stack detail')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '重新加载' }))
    expect(reset).toHaveBeenCalledTimes(1)
  })

  it('announces loading state to assistive technology', () => {
    render(<DashboardLoading />)

    expect(screen.getByRole('status')).toHaveTextContent('页面加载中')
  })

  it('renders an actionable empty state', () => {
    render(
      <EmptyState
        icon={AlertCircle}
        title="暂无客户"
        description="创建第一位客户后开始跟进。"
        action={<Button><Plus className="size-4" />新建客户</Button>}
      />,
    )

    expect(screen.getByRole('button', { name: '新建客户' })).toBeInTheDocument()
  })

  it('constrains the application shell so mobile content cannot widen the body', () => {
    const { container } = render(
      <AppShell role="sales" user={{ fullName: '销售甲', email: 'sales@example.com' }}>
        <div>content</div>
      </AppShell>,
    )

    expect(container.firstElementChild).toHaveClass('overflow-x-clip')
    expect(container.querySelector('main')).toHaveClass('min-w-0')
  })
})
