import { render, screen } from '@testing-library/react'

import Home from '@/app/page'

describe('application shell', () => {
  it('shows the product identity and value proposition', () => {
    render(<Home />)

    expect(screen.getByRole('heading', { name: '智销 CRM' })).toBeInTheDocument()
    expect(screen.getByText('让每一次跟进都清晰可见')).toBeInTheDocument()
  })
})

