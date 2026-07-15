import type { LucideIcon } from 'lucide-react'
import { Activity, BriefcaseBusiness, ContactRound, LayoutDashboard, ListTodo, Settings, Users } from 'lucide-react'

export type AppRole = 'admin' | 'manager' | 'sales'

export type NavigationItem = {
  label: string
  href: string
  icon: LucideIcon
  roles?: AppRole[]
}

export const navigationItems: NavigationItem[] = [
  { label: '首页', href: '/dashboard', icon: LayoutDashboard },
  { label: '客户', href: '/customers', icon: ContactRound },
  { label: '商机', href: '/opportunities', icon: BriefcaseBusiness },
  { label: '任务', href: '/tasks', icon: ListTodo },
  { label: '团队', href: '/team', icon: Users, roles: ['admin', 'manager'] },
  { label: '活动日志', href: '/activity', icon: Activity, roles: ['admin'] },
  { label: '个人设置', href: '/settings/profile', icon: Settings },
]

export function visibleNavigation(role: AppRole) {
  return navigationItems.filter((item) => !item.roles || item.roles.includes(role))
}

