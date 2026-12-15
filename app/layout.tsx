import type { ReactNode } from 'react'
import type { Metadata } from 'next'
import { SiteFrame } from '@/components/site-frame'
import './globals.css'

export const metadata: Metadata = {
  title: 'Shivam Kumar Law Office',
  description: 'Shivam Kumar Law Office',
  icons: {
    icon: '/images/shivam-kumar-law-office-logo.webp',
    shortcut: '/images/shivam-kumar-law-office-logo.webp',
    apple: '/images/shivam-kumar-law-office-logo.webp',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <SiteFrame>{children}</SiteFrame>
      </body>
    </html>
  )
}
