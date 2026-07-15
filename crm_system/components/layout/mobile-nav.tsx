'use client'

import Link from 'next/link'
import { Menu } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Sheet, SheetClose, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { type AppRole, visibleNavigation } from './navigation'

export function MobileNav({ role }: { role: AppRole }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="打开导航" className="md:hidden"><Menu className="size-5" /></Button>
      </SheetTrigger>
      <SheetContent>
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-white/15 text-lg font-bold">智</span>
          <strong>智销 CRM</strong>
        </div>
        <nav className="mt-8 space-y-1" aria-label="移动端主导航">
          {visibleNavigation(role).map(({ label, href, icon: Icon }) => (
            <SheetClose asChild key={href}>
              <Link href={href} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white">
                <Icon className="size-4.5" aria-hidden="true" />{label}
              </Link>
            </SheetClose>
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  )
}

