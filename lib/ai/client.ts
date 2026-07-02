import 'server-only'

import OpenAI from 'openai'
import { zodTextFormat } from 'openai/helpers/zod'

import { errors } from '@/lib/errors/app-error'

import type {
  StructuredAiClient,
  StructuredGenerationRequest,
  StructuredGenerationResponse,
} from './types'

type OpenAiClientConfig = {
  apiKey?: string
  model?: string
}

class OpenAiResponsesClient implements StructuredAiClient {
  private readonly openai: OpenAI

  constructor(
    apiKey: string,
    private readonly model: string,
  ) {
    this.openai = new OpenAI({ apiKey, maxRetries: 0 })
  }

  async generate<T>(
    request: StructuredGenerationRequest<T>,
  ): Promise<StructuredGenerationResponse> {
    const response = await this.openai.responses.parse(
      {
        model: this.model,
        input: [
          { role: 'system', content: request.systemPrompt },
          { role: 'user', content: request.userPrompt },
        ],
        text: {
          format: zodTextFormat(request.schema, request.schemaName),
        },
      },
      { signal: request.signal },
    )

    return {
      output: response.output_parsed,
      model: response.model || this.model,
      ...(response.usage ? {
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
      } : {}),
    }
  }
}

export function isAiConfigured() {
  return Boolean(process.env.OPENAI_API_KEY?.trim())
}

export function createOpenAiClient(config: OpenAiClientConfig = {}): StructuredAiClient {
  const apiKey = config.apiKey ?? process.env.OPENAI_API_KEY
  if (!apiKey?.trim()) {
    throw errors.aiUnavailable('AI 功能尚未配置，请联系管理员设置服务密钥')
  }
  return new OpenAiResponsesClient(apiKey, config.model ?? process.env.OPENAI_MODEL ?? 'gpt-5.6')
}
