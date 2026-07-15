import { NextResponse } from 'next/server'

import { createServerClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const next = requestUrl.searchParams.get('next')
  const safeNext = next?.startsWith('/') && !next.startsWith('//') ? next : '/dashboard'

  if (code) {
    const client = await createServerClient()
    const { error } = await client.auth.exchangeCodeForSession(code)
    if (!error) {
      return NextResponse.redirect(new URL(safeNext, requestUrl.origin))
    }
  }

  return NextResponse.redirect(new URL('/login?reason=callback', requestUrl.origin))
}
