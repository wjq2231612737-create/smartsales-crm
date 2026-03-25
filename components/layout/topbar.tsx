import Link from 'next/link'
import { LogOut } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { signOutAction } from '@/lib/auth/actions'

import { MobileNav } from './mobile-nav'
import type { AppRole } from './navigation'

type TopbarProps = {
  role: AppRole
  user: { fullName: string; email: string }
}

const roleLabels: Record<AppRole, string> = {
  admin: '管理员',
  manager: '销售经理',
  sales: '销售人员',
}

export function Topbar({ role, user }: TopbarProps) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-2">
        <MobileNav role={role} />
        <div><p className="text-xs text-slate-400">工作台</p><p className="font-semibold text-slate-900">销售管理</p></div>
      </div>
      <div className="flex items-center gap-3">
        <Link href="/settings/profile" className="hidden text-right sm:block">
          <span className="block text-sm font-semibold text-slate-800">{user.fullName}</span>
          <span className="block text-xs text-slate-400">{roleLabels[role]}</span>
        </Link>
        <span className="grid size-9 place-items-center rounded-full bg-blue-50 text-sm font-bold text-blue-700" aria-hidden="true">{user.fullName.slice(0, 1)}</span>
        <form action={signOutAction}>
          <Button type="submit" variant="ghost" size="icon" aria-label="退出登录"><LogOut className="size-4.5" /></Button>
        </form>
      </div>
    </header>
  )
}
