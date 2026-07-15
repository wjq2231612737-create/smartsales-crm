import { customerCreateSchema, customerQuerySchema } from '@/lib/validation/customers'

describe('customer validation', () => {
  it('accepts a minimal customer and applies defaults', () => {
    const result = customerCreateSchema.parse({ name: '星海科技' })

    expect(result.level).toBe('c')
    expect(result.status).toBe('lead')
    expect(result.email).toBeNull()
    expect(result.phone).toBeNull()
  })

  it('rejects an empty customer name', () => {
    expect(customerCreateSchema.safeParse({ name: '   ' }).success).toBe(false)
  })

  it('rejects a customer name longer than 100 characters', () => {
    expect(customerCreateSchema.safeParse({ name: '客'.repeat(101) }).success).toBe(false)
  })

  it('normalizes empty email and phone values to null', () => {
    const result = customerCreateSchema.parse({ name: '远景制造', email: '', phone: '  ' })

    expect(result.email).toBeNull()
    expect(result.phone).toBeNull()
  })

  it('rejects an invalid email address', () => {
    expect(customerCreateSchema.safeParse({ name: '云帆教育', email: 'invalid' }).success).toBe(false)
  })

  it('rejects an invalid phone number', () => {
    expect(customerCreateSchema.safeParse({ name: '云帆教育', phone: 'abc' }).success).toBe(false)
  })

  it('rejects notes longer than 5000 characters', () => {
    expect(customerCreateSchema.safeParse({ name: '云帆教育', notes: '备'.repeat(5001) }).success).toBe(false)
  })

  it('applies customer query defaults', () => {
    const result = customerQuerySchema.parse({})

    expect(result.page).toBe(1)
    expect(result.page_size).toBe(20)
    expect(result.sort_by).toBe('created_at')
    expect(result.sort_order).toBe('desc')
  })

  it('rejects a page size above 100', () => {
    expect(customerQuerySchema.safeParse({ page_size: '101' }).success).toBe(false)
  })

  it('rejects unknown query parameters', () => {
    expect(customerQuerySchema.safeParse({ unexpected: 'value' }).success).toBe(false)
  })
})

