'use server'

import type { SupabaseClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'

import { AppError } from '@/lib/errors/app-error'
import { createServerClient } from '@/lib/supabase/server'

import { loadAuthContext } from './session'

export type AuthActionState = {
  ok: boolean
  message: string | null
}

export async function signInWithCredentials(
  credentials: { email: string; password: string },
  client?: SupabaseClient,
): Promise<AuthActionState> {
  try {
    const authClient = client ?? (await createServerClient())
    const { error } = await authClient.auth.signInWithPassword(credentials)

    if (error) {
      return { ok: false, message: '邮箱或密码错误，请重试' }
    }

    return { ok: true, message: null }
  } catch {
    return { ok: false, message: '邮箱或密码错误，请重试' }
  }
}

function safeNextPath(value: FormDataEntryValue | null) {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//')
    ? value
    : '/dashboard'
}

export async function signInAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')

  if (!email || !password) {
    return { ok: false, message: '请输入邮箱和密码' }
  }

  const client = await createServerClient()
  const result = await signInWithCredentials({ email, password }, client)

  if (!result.ok) {
    return result
  }

  try {
    await loadAuthContext(client)
  } catch (error) {
    await client.auth.signOut()
    if (error instanceof AppError && error.code === 'ACCOUNT_DISABLED') {
      return { ok: false, message: '账户已停用，请联系管理员' }
    }
    return { ok: false, message: '登录失败，请联系管理员' }
  }

  redirect(safeNextPath(formData.get('next')))
}

export async function signOutAction() {
  const client = await createServerClient()
  await client.auth.signOut()
  redirect('/login')
}

export async function updatePasswordAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const password = String(formData.get('password') ?? '')
  const confirmation = String(formData.get('confirmation') ?? '')

  if (password.length < 8) {
    return { ok: false, message: '新密码至少需要 8 个字符' }
  }

  if (password !== confirmation) {
    return { ok: false, message: '两次输入的密码不一致' }
  }

  const client = await createServerClient()

  try {
    const context = await loadAuthContext(client)
    const { error: passwordError } = await client.auth.updateUser({ password })
    if (passwordError) {
      return { ok: false, message: '密码更新失败，请稍后重试' }
    }

    const { error: profileError } = await client.rpc('update_my_profile', {
      new_full_name: context.fullName,
      password_changed: true,
    })
    if (profileError) {
      return { ok: false, message: '密码已更新，请重新提交以完成账户设置' }
    }
  } catch {
    return { ok: false, message: '密码更新失败，请重新登录' }
  }

  redirect('/dashboard')
}
