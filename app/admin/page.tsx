'use client'

import { useCallback, useEffect, useState } from 'react'
import { ClientFeedback } from '@/components/client-feedback'

type InternshipApplication = { id: string; name: string; email: string; practiceArea: string; resumeName: string; submittedAt: string; status: string }

export default function AdminDashboardPage() {
  const [feedback, setFeedback] = useState<ClientFeedback[]>([])
  const [applications, setApplications] = useState<InternshipApplication[]>([])

  const loadFeedback = useCallback(async () => {
    const response = await fetch('/api/feedback?admin=1', { cache: 'no-store' })
    if (!response.ok) return
    const result = await response.json() as { feedback?: ClientFeedback[] }
    setFeedback(result.feedback || [])
  }, [])

  const loadApplications = useCallback(async () => {
    const response = await fetch('/api/internship', { cache: 'no-store' })
    if (!response.ok) return
    const result = await response.json() as { applications?: InternshipApplication[] }
    setApplications(result.applications || [])
  }, [])

  useEffect(() => {
    void loadFeedback()
    void loadApplications()
    const timer = window.setInterval(() => { void loadFeedback(); void loadApplications() }, 30000)
    return () => window.clearInterval(timer)
  }, [loadFeedback, loadApplications])

  const updateFeedbackStatus = async (id: string, status: string) => {
    const response = await fetch('/api/feedback', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status }) })
    if (response.ok) await loadFeedback()
  }

  const rejectFeedback = async (id: string) => {
    const response = await fetch('/api/feedback', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, action: 'reject' }) })
    if (response.ok) await loadFeedback()
  }

  const newFeedback = feedback.filter((item) => item.status === 'New').length
  const inReviewFeedback = feedback.filter((item) => item.status === 'In Review').length
  const resolvedFeedback = feedback.filter((item) => item.status === 'Resolved').length
  const pendingApplications = applications.filter((item) => item.status === 'Under Review').length
  const shortlistedApplications = applications.filter((item) => item.status === 'Shortlisted').length
  const interviewingApplications = applications.filter((item) => item.status === 'Interviewing').length

  return <main className="admin-dashboard">
    <aside className="admin-dashboard__sidebar"><a href="/admin" className="admin-dashboard__brand"><span>SK</span><strong>SHIVAM KUMAR<small>LAW OFFICE</small></strong></a><p className="admin-dashboard__label">Workspace</p><nav className="admin-dashboard__nav" aria-label="Admin navigation"><a className="is-active" href="#overview">Overview</a><a href="/admin/reviews">Feedback reviews{newFeedback + inReviewFeedback > 0 && <b>{newFeedback + inReviewFeedback}</b>}</a><a href="/admin/applications">Applications</a><a href="/blog">View website</a></nav><div className="admin-dashboard__sidebar-note"><span>ADMIN PANEL</span><p>Review client feedback and internship applications.</p></div></aside>
    <section className="admin-dashboard__main" id="overview">
      <header className="admin-dashboard__header"><div><p className="admin-dashboard__eyebrow">Admin workspace</p><h1>Good morning, Shivam.</h1><p>Here&apos;s what needs your attention today.</p></div><div className="admin-dashboard__profile"><span>SK</span><strong>Admin</strong></div></header>

      <div className="admin-dashboard__stats"><article><span className="admin-dashboard__stat-icon admin-dashboard__stat-icon--mail" aria-hidden="true" /><p>New feedback</p><strong>{newFeedback}</strong><small>New submissions</small></article><article><span className="admin-dashboard__stat-icon admin-dashboard__stat-icon--check" aria-hidden="true" /><p>In review</p><strong>{inReviewFeedback}</strong><small>Needs attention</small></article><article><span className="admin-dashboard__stat-icon admin-dashboard__stat-icon--apps" aria-hidden="true" /><p>Applications</p><strong>{applications.length}</strong><small>Submitted applications</small></article><article><span className="admin-dashboard__stat-icon admin-dashboard__stat-icon--sync" aria-hidden="true" /><p>Resolved feedback</p><strong>{resolvedFeedback}</strong><small>Completed reviews</small></article></div>

      <div className="admin-dashboard__grid">
        <section className="admin-dashboard__panel admin-dashboard__panel--wide"><div className="admin-dashboard__panel-title"><div><p>Blog moderation</p><h2>Recent client feedback</h2></div><a href="/admin/reviews">Review all →</a></div><div className="admin-dashboard__table-wrap">{feedback.length === 0 ? <p className="admin-dashboard__empty">No client feedback has been submitted yet.</p> : <table className="admin-dashboard__table"><thead><tr><th>Date</th><th>Username / email</th><th>Matter / Feedback</th><th>Status</th><th>Actions</th></tr></thead><tbody>{feedback.slice().reverse().slice(0, 5).map((item) => <tr key={item.id}><td>{new Date(item.submittedAt).toLocaleDateString('en-IN')}</td><td><strong>{item.name}</strong><small className="admin-dashboard__email">{item.email || 'Email not provided'}</small></td><td>{item.message}</td><td><b className={`admin-dashboard__status admin-dashboard__status--${item.status.toLowerCase().replaceAll(' ', '-')}`}>{item.status}</b></td><td><div className="admin-dashboard__row-actions"><button type="button" onClick={() => void updateFeedbackStatus(item.id, 'Resolved')}>Resolved</button><button type="button" onClick={() => void updateFeedbackStatus(item.id, 'In Review')}>Follow-up</button><button type="button" onClick={() => void rejectFeedback(item.id)}>Reject</button></div></td></tr>)}</tbody></table>}</div></section>

        <section className="admin-dashboard__panel"><div className="admin-dashboard__panel-title"><div><p>Workspace</p><h2>Quick actions</h2></div></div><div className="admin-dashboard__actions"><a href="/admin/reviews"><span className="admin-dashboard__action-icon admin-dashboard__action-icon--mail" aria-hidden="true" /><div><strong>Review feedback</strong><small>{newFeedback + inReviewFeedback ? `${newFeedback + inReviewFeedback} needs attention` : 'No pending submissions'}</small></div><b>→</b></a><a href="/admin/applications"><span className="admin-dashboard__action-icon admin-dashboard__action-icon--apps" aria-hidden="true" /><div><strong>Review applications</strong><small>{applications.length} submitted</small></div><b>→</b></a><a href="/blog"><span className="admin-dashboard__action-icon admin-dashboard__action-icon--web" aria-hidden="true" /><div><strong>Open Blogs page</strong><small>See published content</small></div><b>→</b></a></div></section>

        <section className="admin-dashboard__panel admin-dashboard__panel--wide" id="applications"><div className="admin-dashboard__panel-title"><div><p>People &amp; culture</p><h2>Internship applications</h2></div><a href="/admin/applications">Review applications →</a></div>{applications.length === 0 ? <p className="admin-dashboard__empty">No internship applications have been submitted yet.</p> : <div className="admin-dashboard__pipeline"><div><strong>{applications.length}</strong><span>Total applications</span></div><div><strong>{pendingApplications}</strong><span>Pending review</span></div><div><strong>{shortlistedApplications}</strong><span>Shortlisted</span></div><div><strong>{interviewingApplications}</strong><span>Interviews</span></div></div>}</section>
      </div>
    </section>
  </main>
}
