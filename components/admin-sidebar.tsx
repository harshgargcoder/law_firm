'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { AdminLogoutButton } from '@/components/admin-logout-button'

export function AdminSidebar() {
  const pathname = usePathname()
  const [pendingFeedback, setPendingFeedback] = useState(0)
  const [pendingApplications, setPendingApplications] = useState(0)

  useEffect(() => {
    window.sessionStorage.setItem('sklo-admin-active', '1')
    let active = true

    const syncCounts = async () => {
      try {
        const [feedbackRes, appsRes] = await Promise.all([
          fetch('/api/feedback?admin=1', { cache: 'no-store' }),
          fetch('/api/internship', { cache: 'no-store' }),
        ])
        if (!active) return

        if (feedbackRes.ok) {
          const feedbackData = (await feedbackRes.json()) as { feedback?: Array<{ status: string }> }
          const count = (feedbackData.feedback || []).filter(
            (item) => item.status === 'New' || item.status === 'In Review',
          ).length
          setPendingFeedback(count)
        }

        if (appsRes.ok) {
          const appsData = (await appsRes.json()) as { applications?: Array<{ status: string }> }
          const count = (appsData.applications || []).filter(
            (item) => item.status === 'Under Review',
          ).length
          setPendingApplications(count)
        }
      } catch {
        // Keep existing counts if background sync fails.
      }
    }

    void syncCounts()
    const timer = window.setInterval(() => void syncCounts(), 30000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [pathname])

  return (
    <aside className="admin-dashboard__sidebar">
      <a href="/admin" className="admin-dashboard__brand">
        <span>SK</span>
        <strong>SHIVAM KUMAR<small>LAW OFFICE</small></strong>
      </a>

      <p className="admin-dashboard__label">Workspace</p>
      <nav className="admin-dashboard__nav" aria-label="Admin navigation">
        <a className={pathname === '/admin' ? 'is-active' : undefined} href="/admin">
          <span>Overview</span>
        </a>
        <a className={pathname === '/admin/reviews' ? 'is-active' : undefined} href="/admin/reviews">
          <span>Feedback reviews</span>
          {pendingFeedback > 0 && <b>{pendingFeedback}</b>}
        </a>
        <a className={pathname === '/admin/applications' ? 'is-active' : undefined} href="/admin/applications">
          <span>Applications</span>
          {pendingApplications > 0 && <b>{pendingApplications}</b>}
        </a>
        <a href="/blog">
          <span>View website</span>
        </a>
      </nav>

      <p className="admin-dashboard__label admin-dashboard__label--spaced">Public pages</p>
      <nav className="admin-dashboard__nav admin-dashboard__nav--secondary" aria-label="Public website links">
        <a href="/"><span>Home</span><small>↗</small></a>
        <a href="/services"><span>Services</span><small>↗</small></a>
        <a href="/internship"><span>Internship form</span><small>↗</small></a>
        <a href="/contact"><span>Contact</span><small>↗</small></a>
      </nav>

      <div className="admin-dashboard__sidebar-card">
        <span>LIVE QUEUE</span>
        <div>
          <p>Feedback pending</p>
          <strong>{pendingFeedback}</strong>
        </div>
        <div>
          <p>Apps under review</p>
          <strong>{pendingApplications}</strong>
        </div>
      </div>

      {(pathname === '/admin/reviews' || pathname === '/admin/applications') && (
        <div className="admin-dashboard__sidebar-note">
          <AdminLogoutButton className="admin-sidebar-logout" />
        </div>
      )}
    </aside>
  )
}
