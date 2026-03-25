import { createServerClient as createSupabaseServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

import { getSupabasePublicKey, getSupabaseUrl } from './config'

export async function createServerClient() {
  const cookieStore = await cookies()

  return createSupabaseServerClient(getSupabaseUrl(), getSupabasePublicKey(), {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        } catch {
          // Server Components cannot write cookies. proxy.ts refreshes them.
        }
      },
    },
  })
}
