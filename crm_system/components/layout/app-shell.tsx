import type { AppRole } from './navigation'
import { Sidebar } from './sidebar'
import { Topbar } from './topbar'

type AppShellProps = {
  role: AppRole
  user: { fullName: string; email: string }
  children: React.ReactNode
}

export function AppShell({ role, user, children }: AppShellProps) {
  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--page)]">
      <a href="#main-content" className="sr-only z-50 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-blue-700 shadow focus:not-sr-only focus:fixed focus:left-4 focus:top-4">跳到主要内容</a>
      <Sidebar role={role} email={user.email} />
      <div className="min-h-screen min-w-0 md:pl-60">
        <Topbar role={role} user={user} />
        <main id="main-content" className="mx-auto min-w-0 w-full max-w-[1600px] p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
