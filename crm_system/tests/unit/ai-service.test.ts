import { describe, expect, it } from 'vitest'

import { createOpenAiClient } from '@/lib/ai/client'
import {
  AI_TIMEOUT_MS,
  generateStructuredResult,
  type StructuredAiClient,
  type StructuredGenerationRequest,
  type StructuredGenerationResponse,
} from '@/lib/ai/generate'
import { followUpSuggestionSchema } from '@/lib/validation/ai'

const validSuggestion = {
  currentSituation: '客户已完成产品演示，正在评估采购预算。',
  mainRisks: '预算审批时间尚未确定。',
  nextAction: '两天内发送分阶段报价并确认审批人。',
  suggestedScript: '您好，我整理了分阶段方案，想和您确认预算审批节奏。',
}

class FakeAiClient implements StructuredAiClient {
  calls: StructuredGenerationRequest<unknown>[] = []

  constructor(private readonly outputs: Array<unknown | Error>) {}

  async generate<T>(request: StructuredGenerationRequest<T>): Promise<StructuredGenerationResponse> {
    this.calls.push(request as StructuredGenerationRequest<unknown>)
    const next = this.outputs.shift()
    if (next instanceof Error) throw next
    return {
      output: next,
      model: 'fake-model',
      inputTokens: 120,
      outputTokens: 80,
    }
  }
}

describe('AI structured generation', () => {
  it('returns a schema validated structured result', async () => {
    const client = new FakeAiClient([validSuggestion])

    const result = await generateStructuredResult({
      type: 'follow_up_suggestion',
      input: { customer: { name: '星河科技' } },
      schema: followUpSuggestionSchema,
      client,
    })

    expect(result.data).toEqual(validSuggestion)
    expect(result).toMatchObject({ model: 'fake-model', inputTokens: 120, outputTokens: 80 })
    expect(client.calls).toHaveLength(1)
  })

  it('retries exactly once when the first output is invalid', async () => {
    const client = new FakeAiClient([{ currentSituation: '' }, validSuggestion])

    const result = await generateStructuredResult({
      type: 'follow_up_suggestion',
      input: { customer: { name: '星河科技' } },
      schema: followUpSuggestionSchema,
      client,
    })

    expect(result.data).toEqual(validSuggestion)
    expect(client.calls).toHaveLength(2)
    expect(client.calls[1]?.systemPrompt).toContain('上一次输出未通过结构校验')
  })

  it('maps two invalid outputs to a safe AI unavailable error', async () => {
    const client = new FakeAiClient([{ currentSituation: '' }, { nextAction: '继续联系' }])

    await expect(
      generateStructuredResult({
        type: 'follow_up_suggestion',
        input: { customer: { name: '星河科技' } },
        schema: followUpSuggestionSchema,
        client,
      }),
    ).rejects.toMatchObject({ code: 'AI_UNAVAILABLE', status: 503 })
    expect(client.calls).toHaveLength(2)
  })

  it('uses a twenty second default and maps timeouts without retrying', async () => {
    const client: StructuredAiClient = {
      async generate(request) {
        return await new Promise((_resolve, reject) => {
          request.signal.addEventListener(
            'abort',
            () => reject(new DOMException('Timed out', 'AbortError')),
            { once: true },
          )
        })
      },
    }

    expect(AI_TIMEOUT_MS).toBe(20_000)
    await expect(
      generateStructuredResult({
        type: 'follow_up_suggestion',
        input: { customer: { name: '星河科技' } },
        schema: followUpSuggestionSchema,
        client,
        timeoutMs: 10,
      }),
    ).rejects.toMatchObject({ code: 'AI_UNAVAILABLE', status: 503 })
  })

  it('degrades safely when the server API key is missing', () => {
    expect(() => createOpenAiClient({ apiKey: '', model: 'gpt-5.6' })).toThrowError(
      expect.objectContaining({ code: 'AI_UNAVAILABLE', status: 503 }),
    )
  })
})
