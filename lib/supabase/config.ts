function requiredEnvironmentValue(names: string[]) {
  const value = names.map((name) => process.env[name]).find(Boolean)

  if (!value) {
    throw new Error(`缺少环境变量：${names.join(' 或 ')}`)
  }

  return value
}

export function getSupabaseUrl() {
  return requiredEnvironmentValue(['NEXT_PUBLIC_SUPABASE_URL'])
}

export function getSupabasePublicKey() {
  return requiredEnvironmentValue([
    'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  ])
}

export function getSupabaseServiceRoleKey() {
  return requiredEnvironmentValue(['SUPABASE_SERVICE_ROLE_KEY'])
}
