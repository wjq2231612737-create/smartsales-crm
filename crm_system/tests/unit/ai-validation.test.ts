import { customerSummarySchema, followUpSuggestionSchema } from '@/lib/validation/ai'

describe('AI structured output validation', () => {
  it('accepts a valid customer summary', () => {
    const result = customerSummarySchema.parse({
      overview: '客户正在评估年度销售管理方案。',
      highlights: ['已完成需求访谈', '预算已进入审批'],
      risks: ['决策周期可能延后'],
    })

    expect(result.highlights).toHaveLength(2)
  })

  it('rejects a summary without required arrays', () => {
    expect(customerSummarySchema.safeParse({ overview: '缺少关键信息' }).success).toBe(false)
  })

  it('accepts a complete follow up suggestion', () => {
    expect(
      followUpSuggestionSchema.safeParse({
        currentSituation: '需求和预算均已确认。',
        mainRisks: '法务审核时间未知。',
        nextAction: '本周确认法务负责人和审核时间。',
        suggestedScript: '王总您好，我们想提前配合法务准备材料。',
      }).success,
    ).toBe(true)
  })

  it('rejects a suggestion with an empty next action', () => {
    expect(
      followUpSuggestionSchema.safeParse({
        currentSituation: '需求和预算均已确认。',
        mainRisks: '法务审核时间未知。',
        nextAction: '',
        suggestedScript: '您好。',
      }).success,
    ).toBe(false)
  })
})

