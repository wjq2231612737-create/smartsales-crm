import { z } from 'zod'

import { nullableDateTimeSchema, nullableTextSchema, uuidSchema } from './common'

export const taskStatusSchema = z.enum(['todo', 'in_progress', 'done', 'cancelled'])
export const taskPrioritySchema = z.enum(['low', 'normal', 'high'])

export const taskCreateSchema = z
  .object({
    title: z.string().trim().min(1, '请输入任务标题').max(150, '任务标题不能超过 150 个字符'),
    description: nullableTextSchema(5000, '任务描述不能超过 5000 个字符'),
    customer_id: z.preprocess((value) => (value === '' ? null : value), uuidSchema.nullable().optional()).transform((value) => value ?? null),
    assignee_id: uuidSchema,
    due_at: nullableDateTimeSchema,
    priority: taskPrioritySchema.default('normal'),
    status: taskStatusSchema.default('todo'),
  })
  .strict()

export const taskUpdateSchema = taskCreateSchema.partial().refine((value) => Object.keys(value).length > 0, {
  message: '至少提交一个需要修改的字段',
})

export const taskQuerySchema = z
  .object({
    view: z.enum(['mine', 'team', 'today', 'overdue']).default('mine'),
    status: taskStatusSchema.optional(),
    priority: taskPrioritySchema.optional(),
    assignee_id: uuidSchema.optional(),
    page: z.coerce.number().int().min(1).default(1),
    page_size: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict()

export type TaskCreateInput = z.infer<typeof taskCreateSchema>
export type TaskUpdateInput = z.infer<typeof taskUpdateSchema>
export type TaskQuery = z.infer<typeof taskQuerySchema>
