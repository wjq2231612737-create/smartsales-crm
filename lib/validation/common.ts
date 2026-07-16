import { z } from 'zod'

const emptyToNull = (value: unknown) => {
  if (typeof value !== 'string') return value
  const trimmed = value.trim()
  return trimmed.length === 0 ? null : trimmed
}

export const nullableEmailSchema = z
  .preprocess(emptyToNull, z.string().email('邮箱格式不正确').max(254, '邮箱长度不能超过 254 个字符').nullable().optional())
  .transform((value) => value ?? null)

export const nullablePhoneSchema = z
  .preprocess(
    emptyToNull,
    z
      .string()
      .min(6, '电话号码至少包含 6 个字符')
      .max(30, '电话号码不能超过 30 个字符')
      .regex(/^[0-9+()\-\s]+$/, '电话号码格式不正确')
      .nullable()
      .optional(),
  )
  .transform((value) => value ?? null)

export function nullableTextSchema(max: number, message: string) {
  return z
    .preprocess(emptyToNull, z.string().max(max, message).nullable().optional())
    .transform((value) => value ?? null)
}

export const nullableDateTimeSchema = z
  .preprocess(emptyToNull, z.string().datetime({ offset: true, message: '时间格式不正确' }).nullable().optional())
  .transform((value) => value ?? null)

export const nullableDateSchema = z
  .preprocess(emptyToNull, z.string().date('日期格式不正确').nullable().optional())
  .transform((value) => value ?? null)

export const uuidSchema = z.string().uuid('资源编号格式不正确')

