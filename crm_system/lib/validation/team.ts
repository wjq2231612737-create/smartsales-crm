import { z } from 'zod'

import { nullableTextSchema } from './common'

export const appRoleSchema = z.enum(['admin', 'manager', 'sales'])

export const memberCreateSchema = z
  .object({
    full_name: z.string().trim().min(1, '请输入成员姓名').max(100, '成员姓名不能超过 100 个字符'),
    email: z.string().trim().email('邮箱格式不正确').max(254),
    role: appRoleSchema.default('sales'),
    initial_password: z.string().min(8, '初始密码至少包含 8 个字符').max(128),
  })
  .strict()

export const memberUpdateSchema = z
  .object({
    full_name: z.string().trim().min(1).max(100).optional(),
    role: appRoleSchema.optional(),
    is_active: z.boolean().optional(),
    reason: nullableTextSchema(500, '变更原因不能超过 500 个字符'),
  })
  .strict()
  .refine((value) => value.full_name !== undefined || value.role !== undefined || value.is_active !== undefined, {
    message: '至少提交一个需要修改的字段',
  })

export type MemberCreateInput = z.infer<typeof memberCreateSchema>
export type MemberUpdateInput = z.infer<typeof memberUpdateSchema>

