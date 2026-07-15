import type { Metadata } from 'next'

import { Toaster } from 'sonner'

import { HydrationMarker } from '@/components/system/hydration-marker'

import './globals.css'

export const metadata: Metadata = {
  title: {
    default: '智销 CRM',
    template: '%s | 智销 CRM',
  },
  description: '面向小型销售团队的客户关系管理系统',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>
        <HydrationMarker />
        {children}
        <Toaster richColors position="top-right" />
      </body>
    </html>
  )
}
