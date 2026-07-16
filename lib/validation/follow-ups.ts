import { z } from 'zod'

import { nullableDateTimeSchema, nullableTextSchema } from './common'

export const followUpTypeSchema = z.enum(['phone', 'email', 'meeting', 'wechat', 'other'])

export const followUpCreateSchema = z
  .object({
    follow_up_type: followUpTypeSchema,
    occurred_at: z.string().datetime({ offset: true, message: '跟进时间格式不正确' }),
    content: z.string().trim().min(1, '请输入跟进内容').max(5000, '跟进内容不能超过 5000 个字符'),
    result: nullableTextSchema(2000, '跟进结果不能超过 2000 个字符'),
    next_action: nullableTextSchema(2000, '下一步计划不能超过 2000 个字符'),
    next_follow_up_at: nullableDateTimeSchema,
    sync_customer_next_follow_up: z.boolean().default(true),
  })
  .strict()

export const followUpUpdateSchema = followUpCreateSchema.partial().refine((value) => Object.keys(value).length > 0, {
  message: '至少提交一个需要修改的字段',
})

export type FollowUpCreateInput = z.infer<typeof followUpCreateSchema>
export type FollowUpUpdateInput = z.infer<typeof followUpUpdateSchema>

