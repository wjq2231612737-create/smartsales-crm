import 'server-only'

import type { SupabaseClient } from '@supabase/supabase-js'

import { errors } from '@/lib/errors/app-error'
import { createServerClient } from '@/lib/supabase/server'
import type {
  AuthContext,
  CustomerLevel,
  CustomerStatus,
  FollowUpType,
  OpportunityStage,
  TaskPriority,
  TaskStatus,
} from '@/types/domain'

import type {
  AiCustomerContext,
  AiGenerationRecord,
  AiGenerationType,
  AiRepository,
  AiRequestStatus,
} from './types'

export type AiSourceData = {
  customer: {
    id: string
    organizationId: string
    ownerId: string
    name: string
    company: string | null
    email: string | null
    phone: string | null
    address: string | null
    source: string | null
    level: CustomerLevel
    status: CustomerStatus
    notes: string | null
  }
  followUps: Array<{
    id: string
    createdBy: string
    followUpType: FollowUpType
    occurredAt: string
    content: string
    result: string | null
    nextAction: string | null
    nextFollowUpAt: string | null
  }>
  opportunities: Array<{
    id: string
    ownerId: string
    name: string
    stage: OpportunityStage
    amount: number
    probability: number
    expectedCloseDate: string | null
    notes: string | null
  }>
  tasks: Array<{
    id: string
    assigneeId: string
    title: string
    description: string | null
    dueAt: string | null
    priority: TaskPriority
    status: TaskStatus
  }>
}

type CustomerRow = {
  id: string
  organization_id: string
  owner_id: string
  name: string
  company: string | null
  email: string | null
  phone: string | null
  address: string | null
  source: string | null
  level: CustomerLevel
  status: CustomerStatus
  notes: string | null
}

type FollowUpRow = {
  id: string
  created_by: string
  follow_up_type: FollowUpType
  occurred_at: string
  content: string
  result: string | null
  next_action: string | null
  next_follow_up_at: string | null
}

type OpportunityRow = {
  id: string
  owner_id: string
  name: string
  stage: OpportunityStage
  amount: number | string
  probability: number
  expected_close_date: string | null
  notes: string | null
}

type TaskRow = {
  id: string
  assignee_id: string
  title: string
  description: string | null
  due_at: string | null
  priority: TaskPriority
  status: TaskStatus
}

export class SupabaseAiRepository implements AiRepository {
  constructor(private readonly client: SupabaseClient) {}

  async loadAuthorizedData(context: AuthContext, customerId: string): Promise<AiSourceData | null> {
    let customerRequest = this.client
      .from('customers')
      .select('id, organization_id, owner_id, name, company, email, phone, address, source, level, status, notes')
      .eq('id', customerId)
      .eq('organization_id', context.organizationId)
      .is('deleted_at', null)
    if (context.role === 'sales') customerRequest = customerRequest.eq('owner_id', context.userId)

    const { data: customerData, error: customerError } = await customerRequest.maybeSingle()
    if (customerError) throw customerError
    if (!customerData) return null

    const [followUpsResult, opportunitiesResult, tasksResult] = await Promise.all([
      this.client
        .from('follow_ups')
        .select('id, created_by, follow_up_type, occurred_at, content, result, next_action, next_follow_up_at')
        .eq('organization_id', context.organizationId)
        .eq('customer_id', customerId)
        .order('occurred_at', { ascending: false })
        .limit(10),
      this.client
        .from('opportunities')
        .select('id, owner_id, name, stage, amount, probability, expected_close_date, notes')
        .eq('organization_id', context.organizationId)
        .eq('customer_id', customerId)
        .not('stage', 'in', '(won,lost)')
        .order('updated_at', { ascending: false }),
      this.client
        .from('tasks')
        .select('id, assignee_id, title, description, due_at, priority, status')
        .eq('organization_id', context.organizationId)
        .eq('customer_id', customerId)
        .not('status', 'in', '(done,cancelled)')
        .order('due_at', { ascending: true, nullsFirst: false }),
    ])

    if (followUpsResult.error) throw followUpsResult.error
    if (opportunitiesResult.error) throw opportunitiesResult.error
    if (tasksResult.error) throw tasksResult.error

    const customer = customerData as CustomerRow
    return {
      customer: {
        id: customer.id,
        organizationId: customer.organization_id,
        ownerId: customer.owner_id,
        name: customer.name,
        company: customer.company,
        email: customer.email,
        phone: customer.phone,
        address: customer.address,
        source: customer.source,
        level: customer.level,
        status: customer.status,
        notes: customer.notes,
      },
      followUps: ((followUpsResult.data ?? []) as FollowUpRow[]).map((row) => ({
        id: row.id,
        createdBy: row.created_by,
        followUpType: row.follow_up_type,
        occurredAt: row.occurred_at,
        content: row.content,
        result: row.result,
        nextAction: row.next_action,
        nextFollowUpAt: row.next_follow_up_at,
      })),
      opportunities: ((opportunitiesResult.data ?? []) as OpportunityRow[]).map((row) => ({
        id: row.id,
        ownerId: row.owner_id,
        name: row.name,
        stage: row.stage,
        amount: Number(row.amount),
        probability: row.probability,
        expectedCloseDate: row.expected_close_date,
        notes: row.notes,
      })),
      tasks: ((tasksResult.data ?? []) as TaskRow[]).map((row) => ({
        id: row.id,
        assigneeId: row.assignee_id,
        title: row.title,
        description: row.description,
        dueAt: row.due_at,
        priority: row.priority,
        status: row.status,
      })),
    }
  }

  async reserveRequest(
    _context: AuthContext,
    customerId: string,
    type: AiGenerationType,
  ) {
    const { data, error } = await this.client.rpc('reserve_ai_request', {
      customer_id: customerId,
      generation_type: type,
    })
    if (error) throw error
    return String(data)
  }

  async completeRequest(
    _context: AuthContext,
    requestId: string,
    status: AiRequestStatus,
    errorCode?: string,
  ) {
    const { error } = await this.client.rpc('complete_ai_request', {
      request_id: requestId,
      request_status: status,
      request_error_code: errorCode ?? null,
    })
    if (error) throw error
  }

  async saveGeneration(context: AuthContext, record: AiGenerationRecord) {
    const { error } = await this.client.from('ai_generations').insert({
      organization_id: context.organizationId,
      customer_id: record.customerId,
      generated_by: context.userId,
      generation_type: record.type,
      model: record.model,
      prompt_version: record.promptVersion,
      output: record.output,
      input_tokens: record.inputTokens ?? null,
      output_tokens: record.outputTokens ?? null,
      duration_ms: record.durationMs,
    })
    if (error) throw error
  }
}

function truncate(value: string | null, maximum: number) {
  if (!value) return null
  return value.trim().slice(0, maximum) || null
}

async function repositoryOrDefault(repository?: AiRepository) {
  return repository ?? new SupabaseAiRepository(await createServerClient())
}

export async function buildCustomerAiContext(
  context: AuthContext,
  customerId: string,
  repository?: AiRepository,
): Promise<AiCustomerContext> {
  const source = await repositoryOrDefault(repository)
  const data = await source.loadAuthorizedData(context, customerId)
  if (!data) throw errors.notFound()

  return {
    customer: {
      name: data.customer.name.trim().slice(0, 200),
      company: truncate(data.customer.company, 200),
      source: truncate(data.customer.source, 100),
      level: data.customer.level,
      status: data.customer.status,
      notes: truncate(data.customer.notes, 2_000),
    },
    recentFollowUps: data.followUps.slice(0, 10).map((item) => ({
      followUpType: item.followUpType,
      occurredAt: item.occurredAt,
      content: truncate(item.content, 1_500) ?? '',
      result: truncate(item.result, 1_000),
      nextAction: truncate(item.nextAction, 1_000),
      nextFollowUpAt: item.nextFollowUpAt,
    })),
    openOpportunities: data.opportunities.map((item) => ({
      name: item.name.trim().slice(0, 200),
      stage: item.stage,
      amount: item.amount,
      probability: item.probability,
      expectedCloseDate: item.expectedCloseDate,
      notes: truncate(item.notes, 1_000),
    })),
    incompleteTasks: data.tasks.map((item) => ({
      title: item.title.trim().slice(0, 200),
      description: truncate(item.description, 1_000),
      dueAt: item.dueAt,
      priority: item.priority,
      status: item.status,
    })),
  }
}
