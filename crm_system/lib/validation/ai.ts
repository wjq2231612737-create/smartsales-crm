import { z } from 'zod'

import { uuidSchema } from './common'

const aiText = z.string().trim().min(1, 'AI 输出字段不能为空').max(4000, 'AI 输出字段过长')

export const customerSummarySchema = z
  .object({
    overview: aiText,
    highlights: z.array(aiText.max(500)).max(8),
    risks: z.array(aiText.max(500)).max(8),
  })
  .strict()

export const followUpSuggestionSchema = z
  .object({
    currentSituation: aiText,
    mainRisks: aiText,
    nextAction: aiText,
    suggestedScript: aiText,
  })
  .strict()

export const aiCustomerRequestSchema = z.object({ customer_id: uuidSchema }).strict()

export type CustomerSummary = z.infer<typeof customerSummarySchema>
export type FollowUpSuggestion = z.infer<typeof followUpSuggestionSchema>

