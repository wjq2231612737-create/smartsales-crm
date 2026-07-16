import { z } from 'zod'
import { ok } from '@/lib/api/responses'
import { withApiRoute } from '@/lib/api/route'
import { requireSession } from '@/lib/auth/session'
import { AppError } from '@/lib/errors/app-error'
import { createServerClient } from '@/lib/supabase/server'
const schema = z.object({ full_name: z.string().trim().min(1).max(100) }).strict()
export const PATCH = withApiRoute(async (request, _context, requestId) => { let body; try { body = await request.json() } catch { throw new AppError('VALIDATION_ERROR', '请求内容不是有效的 JSON', 400) } await requireSession(); const { full_name } = schema.parse(body); const client = await createServerClient(); const { data, error } = await client.rpc('update_my_profile', { new_full_name: full_name, password_changed: false }); if (error) throw error; return ok(data, requestId) })
