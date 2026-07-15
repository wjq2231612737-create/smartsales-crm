import { z } from 'zod'

import { nullableEmailSchema, nullablePhoneSchema, nullableTextSchema } from './common'

export const contactCreateSchema = z
  .object({
    name: z.string().trim().min(1, '请输入联系人姓名').max(100, '联系人姓名不能超过 100 个字符'),
    title: nullableTextSchema(100, '职位不能超过 100 个字符'),
    phone: nullablePhoneSchema,
    email: nullableEmailSchema,
    is_primary: z.boolean().default(false),
    notes: nullableTextSchema(2000, '联系人备注不能超过 2000 个字符'),
  })
  .strict()

export const contactUpdateSchema = contactCreateSchema.partial().refine((value) => Object.keys(value).length > 0, {
  message: '至少提交一个需要修改的字段',
})

export type ContactCreateInput = z.infer<typeof contactCreateSchema>
export type ContactUpdateInput = z.infer<typeof contactUpdateSchema>

