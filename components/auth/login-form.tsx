'use client'

import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'
import { LockKeyhole, LogIn, Mail } from 'lucide-react'

import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { signInAction, type AuthActionState } from '@/lib/auth/actions'

const initialState: AuthActionState = { ok: false, message: null }

function SubmitButton() {
  const { pending } = useFormStatus()

  return (
    <Button type="submit" className="w-full" size="lg" disabled={pending}>
      <LogIn className="size-4" aria-hidden="true" />
      {pending ? '正在登录…' : '登录工作台'}
    </Button>
  )
}

export function LoginForm({ nextPath }: { nextPath?: string }) {
  const [state, formAction] = useActionState(signInAction, initialState)

  return (
    <form action={formAction} className="space-y-5">
      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}
      {state.message ? <Alert className="border-red-200 bg-red-50 text-red-800">{state.message}</Alert> : null}

      <div className="space-y-2">
        <label htmlFor="email" className="text-sm font-semibold text-slate-700">
          邮箱
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <Input
            id="email"
            name="email"
            type="email"
            defaultValue="sales@smartsales.demo"
            autoComplete="email"
            className="pl-10"
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="password" className="text-sm font-semibold text-slate-700">
          密码
        </label>
        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <Input
            id="password"
            name="password"
            type="password"
            defaultValue="Sales123!"
            autoComplete="current-password"
            className="pl-10"
            required
          />
        </div>
      </div>

      <SubmitButton />
    </form>
  )
}
