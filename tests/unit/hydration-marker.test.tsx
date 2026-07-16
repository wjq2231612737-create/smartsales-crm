import { render, waitFor } from '@testing-library/react'

import { HydrationMarker } from '@/components/system/hydration-marker'

describe('HydrationMarker', () => {
  it('marks the document when client effects are ready', async () => {
    delete document.documentElement.dataset.hydrated

    const { container } = render(<HydrationMarker />)

    await waitFor(() => expect(document.documentElement.dataset.hydrated).toBe('true'))
    expect(container.querySelector('[data-hydration-marker="true"]')).toBeInTheDocument()
  })
})
