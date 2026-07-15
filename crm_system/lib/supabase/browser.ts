'use client'

import { createBrowserClient as createSupabaseBrowserClient } from '@supabase/ssr'

import { getSupabasePublicKey, getSupabaseUrl } from './config'

export function createBrowserClient() {
  return createSupabaseBrowserClient(getSupabaseUrl(), getSupabasePublicKey())
}
