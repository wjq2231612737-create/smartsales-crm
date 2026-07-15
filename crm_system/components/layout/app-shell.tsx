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
    <div className="min-h-screen bg-[var(--page)]">
      <Sidebar role={role} email={user.email} />
      <div className="min-h-screen md:pl-60">
        <Topbar role={role} user={user} />
        <main className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}

