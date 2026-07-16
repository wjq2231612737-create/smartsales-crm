import { z } from 'zod'

import { nullableDateSchema, nullableTextSchema, uuidSchema } from './common'

export const opportunityStageSchema = z.enum(['initial', 'discovery', 'proposal', 'negotiation', 'won', 'lost'])

export const opportunityCreateSchema = z
  .object({
    name: z.string().trim().min(1, '请输入商机名称').max(100, '商机名称不能超过 100 个字符'),
    customer_id: uuidSchema,
    owner_id: uuidSchema.optional(),
    stage: opportunityStageSchema.default('initial'),
    amount: z.coerce.number().min(0, '预计金额不能为负数').max(999999999999.99, '预计金额过大').default(0),
    probability: z.coerce.number().int().min(0).max(100).default(10),
    expected_close_date: nullableDateSchema,
    notes: nullableTextSchema(5000, '商机备注不能超过 5000 个字符'),
  })
  .strict()

export const opportunityUpdateSchema = opportunityCreateSchema.partial().refine((value) => Object.keys(value).length > 0, {
  message: '至少提交一个需要修改的字段',
})

export const opportunityStageUpdateSchema = z.object({ stage: opportunityStageSchema }).strict()

export type OpportunityCreateInput = z.infer<typeof opportunityCreateSchema>
export type OpportunityUpdateInput = z.infer<typeof opportunityUpdateSchema>

