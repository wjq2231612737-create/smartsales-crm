import { describe, expect, it } from 'vitest'
import { NextRequest } from 'next/server'

import { buildCustomerAiContext, type AiSourceData } from '@/lib/ai/context'
import {
  generateCustomerAi,
  type StructuredAiClient,
  type StructuredGenerationRequest,
} from '@/lib/ai/generate'
import { assertAiRateLimit } from '@/lib/ai/rate-limit'
import { createAiPostRoute } from '@/lib/ai/http'
import type {
  AiGenerationRecord,
  AiRepository,
  AiRequestStatus,
} from '@/lib/ai/types'
import type { AuthContext } from '@/types/domain'

const authContext: AuthContext = {
  userId: 'user-secret-id',
  organizationId: 'organization-secret-id',
  role: 'sales',
  fullName: '销售甲',
  email: 'sales@example.com',
}

const sourceData: AiSourceData = {
  customer: {
    id: 'customer-secret-id',
    organizationId: 'organization-secret-id',
    ownerId: 'user-secret-id',
    name: '星河科技',
    company: '星河科技有限公司',
    email: 'private@example.com',
    phone: '13800000000',
    address: '敏感地址一号',
    source: '客户转介绍',
    level: 'a',
    status: 'qualified',
    notes: '关注数据安全与交付周期',
  },
  followUps: [
    {
      id: 'follow-secret-id',
      createdBy: 'user-secret-id',
      followUpType: 'meeting',
      occurredAt: '2026-07-14T08:00:00.000Z',
      content: '完成产品演示',
      result: '客户认可方案',
      nextAction: '发送报价',
      nextFollowUpAt: '2026-07-17T08:00:00.000Z',
    },
  ],
  opportunities: [
    {
      id: 'opportunity-secret-id',
      ownerId: 'user-secret-id',
      name: '年度软件订阅',
      stage: 'proposal',
      amount: 120000,
      probability: 60,
      expectedCloseDate: '2026-08-31',
      notes: '等待预算确认',
    },
  ],
  tasks: [
    {
      id: 'task-secret-id',
      assigneeId: 'user-secret-id',
      title: '发送正式报价',
      description: '包含实施计划',
      dueAt: '2026-07-17T02:00:00.000Z',
      priority: 'high',
      status: 'todo',
    },
  ],
}

class MemoryAiRepository implements AiRepository {
  source: AiSourceData | null = sourceData
  reserveError: unknown = null
  completions: Array<{ id: string; status: AiRequestStatus; errorCode?: string }> = []
  generations: AiGenerationRecord[] = []

  async loadAuthorizedData() {
    return this.source
  }

  async reserveRequest() {
    if (this.reserveError) throw this.reserveError
    return 'request-1'
  }

  async completeRequest(
    _context: AuthContext,
    requestId: string,
    status: AiRequestStatus,
    errorCode?: string,
  ) {
    this.completions.push({ id: requestId, status, ...(errorCode ? { errorCode } : {}) })
  }

  async saveGeneration(_context: AuthContext, record: AiGenerationRecord) {
    this.generations.push(record)
  }
}

describe('AI customer routes and service boundaries', () => {
  it('returns a unified success envelope from the summary route', async () => {
    const route = createAiPostRoute('customer_summary', {
      authenticate: async () => authContext,
      generate: async (input) => ({ overview: input.customerId, highlights: [], risks: [] }),
    })
    const request = new NextRequest('http://localhost/api/ai/customer_summary', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'http://localhost' },
      body: JSON.stringify({ customer_id: '11111111-1111-4111-8111-111111111111' }),
    })

    const response = await route(request, { params: Promise.resolve({}) })
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.data).toEqual({
      overview: '11111111-1111-4111-8111-111111111111',
      highlights: [],
      risks: [],
    })
    expect(body.meta.request_id).toEqual(expect.any(String))
  })

  it('returns a unified validation error from an AI route', async () => {
    const route = createAiPostRoute('follow_up_suggestion', {
      authenticate: async () => authContext,
      generate: async () => ({ throw: 'must not run' }),
    })
    const request = new NextRequest('http://localhost/api/ai/follow_up_suggestion', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'http://localhost' },
      body: JSON.stringify({ customer_id: 'invalid' }),
    })

    const response = await route(request, { params: Promise.resolve({}) })
    const body = await response.json()

    expect(response.status).toBe(400)
    expect(body.error).toMatchObject({
      code: 'VALIDATION_ERROR',
      request_id: expect.any(String),
    })
  })

  it('maps the atomic hourly user limit to RATE_LIMITED', async () => {
    const repository = new MemoryAiRepository()
    repository.reserveError = { message: 'AI_HOURLY_LIMIT' }

    await expect(
      assertAiRateLimit(authContext, 'customer-secret-id', 'customer_summary', repository),
    ).rejects.toMatchObject({ code: 'RATE_LIMITED', status: 429 })
  })

  it('maps the thirty second customer cooldown to RATE_LIMITED', async () => {
    const repository = new MemoryAiRepository()
    repository.reserveError = { message: 'AI_CUSTOMER_COOLDOWN' }

    await expect(
      assertAiRateLimit(authContext, 'customer-secret-id', 'follow_up_suggestion', repository),
    ).rejects.toMatchObject({ code: 'RATE_LIMITED', status: 429 })
  })

  it('returns not found when authorized customer context cannot be loaded', async () => {
    const repository = new MemoryAiRepository()
    repository.source = null

    await expect(
      buildCustomerAiContext(authContext, 'customer-secret-id', repository),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', status: 404 })
  })

  it('minimizes authorized data before sending it to the model and logs success', async () => {
    const repository = new MemoryAiRepository()
    let captured: StructuredGenerationRequest<unknown> | undefined
    const client: StructuredAiClient = {
      async generate(request) {
        captured = request as StructuredGenerationRequest<unknown>
        return {
          output: {
            overview: '客户已进入方案评估阶段。',
            highlights: ['已完成产品演示', '年度订阅商机金额十二万元'],
            risks: ['预算审批时间待确认'],
          },
          model: 'fake-model',
          inputTokens: 180,
          outputTokens: 60,
        }
      },
    }

    const result = await generateCustomerAi({
      context: authContext,
      customerId: 'customer-secret-id',
      type: 'customer_summary',
      repository,
      client,
    })

    expect(result.overview).toContain('方案评估')
    const prompt = captured?.userPrompt ?? ''
    expect(prompt).toContain('星河科技')
    expect(prompt).toContain('完成产品演示')
    expect(prompt).not.toContain('customer-secret-id')
    expect(prompt).not.toContain('organization-secret-id')
    expect(prompt).not.toContain('user-secret-id')
    expect(prompt).not.toContain('private@example.com')
    expect(prompt).not.toContain('13800000000')
    expect(prompt).not.toContain('敏感地址一号')
    expect(repository.generations).toHaveLength(1)
    expect(repository.generations[0]).toMatchObject({
      customerId: 'customer-secret-id',
      type: 'customer_summary',
      model: 'fake-model',
      inputTokens: 180,
      outputTokens: 60,
    })
    expect(repository.completions).toEqual([{ id: 'request-1', status: 'succeeded' }])
  })

  it('records a failed request when both model outputs are invalid', async () => {
    const repository = new MemoryAiRepository()
    const client: StructuredAiClient = {
      async generate() {
        return { output: { overview: '' }, model: 'fake-model' }
      },
    }

    await expect(
      generateCustomerAi({
        context: authContext,
        customerId: 'customer-secret-id',
        type: 'customer_summary',
        repository,
        client,
      }),
    ).rejects.toMatchObject({ code: 'AI_UNAVAILABLE' })
    expect(repository.completions).toEqual([
      { id: 'request-1', status: 'failed', errorCode: 'AI_UNAVAILABLE' },
    ])
  })
})
