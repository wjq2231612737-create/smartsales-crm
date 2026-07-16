'use client'

import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'
import { KeyRound } from 'lucide-react'

import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { updatePasswordAction, type AuthActionState } from '@/lib/auth/actions'

const initialState: AuthActionState = { ok: false, message: null }

function SubmitButton() {
  const { pending } = useFormStatus()

  return (
    <Button type="submit" className="w-full" disabled={pending}>
      <KeyRound className="size-4" aria-hidden="true" />
      {pending ? '正在保存…' : '保存新密码'}
    </Button>
  )
}

export function UpdatePasswordForm() {
  const [state, formAction] = useActionState(updatePasswordAction, initialState)

  return (
    <form action={formAction} className="space-y-5">
      {state.message ? <Alert className="border-red-200 bg-red-50 text-red-800">{state.message}</Alert> : null}
      <div className="space-y-2">
        <label htmlFor="password" className="text-sm font-semibold text-slate-700">新密码</label>
        <Input id="password" name="password" type="password" minLength={8} autoComplete="new-password" required />
        <p className="text-xs text-slate-500">至少 8 个字符，建议包含大小写字母、数字和符号。</p>
      </div>
      <div className="space-y-2">
        <label htmlFor="confirmation" className="text-sm font-semibold text-slate-700">确认新密码</label>
        <Input id="confirmation" name="confirmation" type="password" minLength={8} autoComplete="new-password" required />
      </div>
      <SubmitButton />
    </form>
  )
}
