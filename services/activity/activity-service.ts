import type { SupabaseClient } from '@supabase/supabase-js'
import { assertRole } from '@/lib/permissions/guards'
import { createServerClient } from '@/lib/supabase/server'
import type { ActivityLog, AuthContext } from '@/types/domain'

export type ActivityQuery = { entity_type?: string; action?: string; page?: number; page_size?: number }
export interface ActivityRepository { list(context: AuthContext, query: Required<Pick<ActivityQuery, 'page' | 'page_size'>> & ActivityQuery): Promise<ActivityLog[]> }
class SupabaseActivityRepository implements ActivityRepository {
  constructor(private client: SupabaseClient) {}
  async list(context: AuthContext, query: Required<Pick<ActivityQuery, 'page' | 'page_size'>> & ActivityQuery) { let request = this.client.from('activity_logs').select('*').eq('organization_id', context.organizationId); if (query.entity_type) request = request.eq('entity_type', query.entity_type); if (query.action) request = request.eq('action', query.action); const from = (query.page - 1) * query.page_size; const { data, error } = await request.order('created_at', { ascending: false }).range(from, from + query.page_size - 1); if (error) throw error; return (data ?? []).map((row) => ({ id: row.id, organizationId: row.organization_id, actorId: row.actor_id, entityType: row.entity_type, entityId: row.entity_id, action: row.action, metadata: row.metadata as Record<string, unknown>, createdAt: row.created_at })) }
}
export async function listActivity(context: AuthContext, query: ActivityQuery = {}, repository?: ActivityRepository) { assertRole(context, ['admin']); const normalized = { ...query, page: query.page ?? 1, page_size: Math.min(query.page_size ?? 50, 100) }; const source = repository ?? new SupabaseActivityRepository(await createServerClient()); return { items: await source.list(context, normalized), meta: { page: normalized.page, page_size: normalized.page_size } } }
