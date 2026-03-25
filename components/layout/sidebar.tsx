'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { cn } from '@/lib/utils'
import { type AppRole, visibleNavigation } from './navigation'

export function Sidebar({ role, email }: { role: AppRole; email: string }) {
  const pathname = usePathname() ?? ''

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-[var(--navy)] px-4 py-5 text-white md:flex">
      <Link href="/dashboard" className="flex items-center gap-3 px-2">
        <span className="grid size-10 place-items-center rounded-xl bg-white/15 text-lg font-bold">智</span>
        <span><strong className="block">智销 CRM</strong><span className="text-xs text-slate-300">SmartSales</span></span>
      </Link>
      <nav className="mt-8 flex-1 space-y-1" aria-label="主导航">
        {visibleNavigation(role).map(({ label, href, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`)
          return (
            <Link key={href} href={href} className={cn('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white', active && 'bg-white/12 text-white')}>
              <Icon className="size-4.5" aria-hidden="true" />
              {label}
            </Link>
          )
        })}
      </nav>
      <div className="rounded-xl bg-white/8 px-3 py-3 text-xs text-slate-300">
        <p className="truncate">{email}</p>
        <p className="mt-1 text-slate-400">安全会话已启用</p>
      </div>
    </aside>
  )
}
