import { describe, expect, it, vi } from 'vitest'

import { signInWithCredentials } from '@/lib/auth/actions'
import { loadAuthContext } from '@/lib/auth/session'

const activeProfile = {
  id: 'user-1',
  organization_id: 'org-1',
  full_name: '张伟',
  email: 'sales@smartsales.demo',
  role: 'sales' as const,
  is_active: true,
  must_change_password: false,
}

function createAuthClient(options?: {
  user?: { id: string; email?: string } | null
  profile?: typeof activeProfile | null
  signInError?: Error | null
}) {
  const maybeSingle = vi.fn().mockResolvedValue({
    data: options?.profile === undefined ? activeProfile : options.profile,
    error: null,
  })
  const eq = vi.fn().mockReturnValue({ maybeSingle })
  const select = vi.fn().mockReturnValue({ eq })
  const from = vi.fn().mockReturnValue({ select })

  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: options?.user === undefined ? { id: 'user-1', email: activeProfile.email } : options.user },
        error: null,
      }),
      signInWithPassword: vi.fn().mockResolvedValue({
        data: { user: null, session: null },
        error: options?.signInError ?? null,
      }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
    },
    from,
  }
}

describe('authentication boundaries', () => {
  it('returns a safe generic error for invalid credentials', async () => {
    const client = createAuthClient({ signInError: new Error('Invalid login credentials') })

    await expect(
      signInWithCredentials(
        { email: 'unknown@example.com', password: 'wrong-password' },
        client as never,
      ),
    ).resolves.toEqual({ ok: false, message: '邮箱或密码错误，请重试' })
  })

  it('uses the same safe error for unexpected login failures', async () => {
    const client = createAuthClient()
    client.auth.signInWithPassword.mockRejectedValueOnce(new Error('database connection details'))

    await expect(
      signInWithCredentials(
        { email: 'sales@smartsales.demo', password: 'Sales123!' },
        client as never,
      ),
    ).resolves.toEqual({ ok: false, message: '邮箱或密码错误，请重试' })
  })

  it('signals that a protected route must redirect without a user', async () => {
    const client = createAuthClient({ user: null })

    await expect(loadAuthContext(client as never)).rejects.toMatchObject({
      code: 'UNAUTHENTICATED',
      status: 401,
    })
  })

  it('rejects inactive accounts even when Auth has a valid user', async () => {
    const client = createAuthClient({
      profile: { ...activeProfile, is_active: false },
    })

    await expect(loadAuthContext(client as never)).rejects.toMatchObject({
      code: 'ACCOUNT_DISABLED',
      status: 403,
    })
  })

  it('returns the authorized organization and role for active users', async () => {
    const client = createAuthClient()

    await expect(loadAuthContext(client as never)).resolves.toEqual({
      userId: 'user-1',
      organizationId: 'org-1',
      role: 'sales',
      fullName: '张伟',
      email: 'sales@smartsales.demo',
      mustChangePassword: false,
    })
  })
})
