import { assertTrustedOrigin } from '@/lib/security/origin'

function request(method: string, origin?: string) {
  return new Request('https://crm.example.com/api/customers', {
    method,
    headers: origin ? { origin } : undefined,
  })
}

describe('state changing request origin validation', () => {
  it('allows safe methods without an origin header', () => {
    expect(() => assertTrustedOrigin(request('GET'))).not.toThrow()
  })

  it('allows a same origin state changing request', () => {
    expect(() => assertTrustedOrigin(request('POST', 'https://crm.example.com'))).not.toThrow()
  })

  it('rejects missing and cross origin state changing requests', () => {
    expect(() => assertTrustedOrigin(request('PATCH'))).toThrow(expect.objectContaining({ code: 'FORBIDDEN' }))
    expect(() => assertTrustedOrigin(request('DELETE', 'https://attacker.example'))).toThrow(
      expect.objectContaining({ code: 'FORBIDDEN' }),
    )
  })
})
