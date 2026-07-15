import { z } from 'zod'

import { nullableDateTimeSchema, nullableEmailSchema, nullablePhoneSchema, nullableTextSchema, uuidSchema } from './common'

export const customerStatusSchema = z.enum(['lead', 'contacted', 'qualified', 'won', 'lost'])
export const customerLevelSchema = z.enum(['a', 'b', 'c'])

export const customerCreateSchema = z
  .object({
    name: z.string().trim().min(1, '请输入客户名称').max(100, '客户名称不能超过 100 个字符'),
    company: nullableTextSchema(100, '公司名称不能超过 100 个字符'),
    owner_id: uuidSchema.optional(),
    source: nullableTextSchema(50, '客户来源不能超过 50 个字符'),
    level: customerLevelSchema.default('c'),
    status: customerStatusSchema.default('lead'),
    phone: nullablePhoneSchema,
    email: nullableEmailSchema,
    address: nullableTextSchema(500, '地址不能超过 500 个字符'),
    notes: nullableTextSchema(5000, '备注不能超过 5000 个字符'),
    next_follow_up_at: nullableDateTimeSchema,
  })
  .strict()

export const customerUpdateSchema = customerCreateSchema.partial().refine((value) => Object.keys(value).length > 0, {
  message: '至少提交一个需要修改的字段',
})

export const customerQuerySchema = z
  .object({
    q: z.string().trim().max(100, '搜索关键词不能超过 100 个字符').optional(),
    owner_id: uuidSchema.optional(),
    status: customerStatusSchema.optional(),
    level: customerLevelSchema.optional(),
    source: z.string().trim().max(50).optional(),
    sort_by: z.enum(['created_at', 'updated_at', 'next_follow_up_at']).default('created_at'),
    sort_order: z.enum(['asc', 'desc']).default('desc'),
    page: z.coerce.number().int().min(1).default(1),
    page_size: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict()

export type CustomerCreateInput = z.infer<typeof customerCreateSchema>
export type CustomerUpdateInput = z.infer<typeof customerUpdateSchema>
export type CustomerQuery = z.infer<typeof customerQuerySchema>

