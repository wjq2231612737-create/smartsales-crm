import type { SupabaseClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'

import { AppError, errors } from '@/lib/errors/app-error'
import { createServerClient } from '@/lib/supabase/server'
import type { AppRole, AuthContext } from '@/types/domain'

type ProfileRow = {
  id: string
  organization_id: string
  full_name: string
  email: string
  role: AppRole
  is_active: boolean
  must_change_password: boolean
}

export type AuthSession = AuthContext & {
  mustChangePassword: boolean
}

export async function loadAuthContext(client: SupabaseClient): Promise<AuthSession> {
  const {
    data: { user },
    error: userError,
  } = await client.auth.getUser()

  if (userError || !user) {
    throw errors.unauthenticated()
  }

  const { data, error: profileError } = await client
    .from('profiles')
    .select('id, organization_id, full_name, email, role, is_active, must_change_password')
    .eq('id', user.id)
    .maybeSingle()
  const profile = data as ProfileRow | null

  if (profileError || !profile) {
    throw errors.forbidden()
  }

  if (!profile.is_active) {
    throw errors.accountDisabled()
  }

  return {
    userId: profile.id,
    organizationId: profile.organization_id,
    role: profile.role,
    fullName: profile.full_name,
    email: profile.email || user.email || '',
    mustChangePassword: profile.must_change_password,
  }
}

export async function requireSession(): Promise<AuthSession> {
  const client = await createServerClient()

  try {
    return await loadAuthContext(client)
  } catch (error) {
    if (error instanceof AppError && error.code === 'ACCOUNT_DISABLED') {
      await client.auth.signOut()
      redirect('/login?reason=disabled')
    }

    if (error instanceof AppError && error.code === 'UNAUTHENTICATED') {
      redirect('/login')
    }

    throw error
  }
}
