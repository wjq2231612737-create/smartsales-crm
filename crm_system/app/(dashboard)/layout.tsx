import { redirect } from 'next/navigation'

import { AppShell } from '@/components/layout/app-shell'
import { requireSession } from '@/lib/auth/session'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession()

  if (session.mustChangePassword) {
    redirect('/settings/profile')
  }

  return (
    <AppShell
      role={session.role}
      user={{ fullName: session.fullName, email: session.email }}
    >
      {children}
    </AppShell>
  )
}
