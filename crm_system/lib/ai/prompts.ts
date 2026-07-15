import type { AiGenerationType } from './types'

type PromptDefinition = {
  version: string
  schemaName: string
  systemPrompt: string
}

export const AI_PROMPTS: Record<AiGenerationType, PromptDefinition> = {
  customer_summary: {
    version: 'customer-summary-v1',
    schemaName: 'customer_summary',
    systemPrompt:
      '你是企业 CRM 的销售分析助手。请只根据提供的客户业务上下文生成简洁、可核查的中文总结。不得补造事实，不得猜测个人隐私。重点提炼客户现状、积极信号和待处理风险。',
  },
  follow_up_suggestion: {
    version: 'follow-up-suggestion-v1',
    schemaName: 'follow_up_suggestion',
    systemPrompt:
      '你是企业 CRM 的销售教练。请只根据提供的客户业务上下文生成可执行的中文跟进草稿。不得补造事实，不得承诺价格或合同条款。建议应包含当前情况、主要风险、下一步动作和可直接修改的沟通话术。',
  },
}

export function buildAiUserPrompt(type: AiGenerationType, input: unknown) {
  const task =
    type === 'customer_summary'
      ? '请生成客户销售摘要。'
      : '请生成下一次客户跟进建议。'
  return `${task}\n以下数据已经过访问控制和最小化处理：\n${JSON.stringify(input)}`
}
