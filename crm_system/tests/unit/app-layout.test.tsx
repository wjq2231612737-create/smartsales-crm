import { render, screen } from '@testing-library/react'

import { AppShell } from '@/components/layout/app-shell'

const user = {
  fullName: '王经理',
  email: 'manager@demo.local',
}

describe('responsive application layout', () => {
  it('shows manager navigation and the current user', () => {
    render(
      <AppShell role="manager" user={user}>
        <p>页面内容</p>
      </AppShell>,
    )

    expect(screen.getByRole('link', { name: '首页' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '客户' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '商机' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '任务' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '团队' })).toBeInTheDocument()
    expect(screen.getByText('王经理')).toBeInTheDocument()
  })

  it('hides the activity log from a sales user', () => {
    render(
      <AppShell role="sales" user={{ fullName: '李销售', email: 'sales@demo.local' }}>
        <p>页面内容</p>
      </AppShell>,
    )

    expect(screen.queryByRole('link', { name: '活动日志' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '打开导航' })).toBeInTheDocument()
  })
})

