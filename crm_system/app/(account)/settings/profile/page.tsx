import Link from 'next/link'
import { KeyRound } from 'lucide-react'

import { UpdatePasswordForm } from '@/components/auth/update-password-form'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { requireSession } from '@/lib/auth/session'

export default async function ProfileSettingsPage() {
  const session = await requireSession()

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10 sm:py-16">
      <div className="mx-auto max-w-lg">
        <Link href={session.mustChangePassword ? '/' : '/dashboard'} className="mb-8 flex items-center gap-3 text-slate-900">
          <span className="grid size-10 place-items-center rounded-xl bg-[var(--navy)] font-bold text-white">智</span>
          <strong>智销 CRM</strong>
        </Link>
        <Card>
          <CardHeader>
            <span className="mb-2 grid size-12 place-items-center rounded-2xl bg-blue-50 text-blue-600"><KeyRound className="size-5" /></span>
            <CardTitle className="text-2xl">{session.mustChangePassword ? '设置新密码' : '修改密码'}</CardTitle>
            <CardDescription>
              {session.mustChangePassword
                ? '首次登录需要更新初始密码，完成后即可进入工作台。'
                : `当前账户：${session.email}`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <UpdatePasswordForm />
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
