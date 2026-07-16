'use client'

import { useEffect, useRef } from 'react'

export function HydrationMarker() {
  const marker = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    document.documentElement.dataset.hydrated = 'true'
    marker.current?.setAttribute('data-hydration-marker', 'true')
  }, [])

  return <span ref={marker} aria-hidden="true" data-hydration-marker="false" hidden />
}
