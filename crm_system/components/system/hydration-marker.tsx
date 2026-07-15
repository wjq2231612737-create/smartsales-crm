'use client'

import { useEffect, useState } from 'react'

export function HydrationMarker() {
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    document.documentElement.dataset.hydrated = 'true'
    setHydrated(true)
  }, [])

  return <span aria-hidden="true" data-hydration-marker={hydrated ? 'true' : 'false'} hidden />
}
