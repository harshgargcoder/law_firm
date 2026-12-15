'use client'

import { useCallback, useEffect, useState } from 'react'

type InternshipApplication = {
  id: string
  name: string
  email: string
  phone: string
  practiceArea: string
  coverLetter: string
  resumeName: string
  resumeUrl: string
  submittedAt: string
  status: string
}

export default function AdminApplicationsPage() {
  const [applications, setApplications] = useState<InternshipApplication[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadApplications = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/internship', { cache: 'no-store' })
      const result = await response.json() as { applications?: InternshipApplication[]; error?: string }
      if (!response.ok) throw new Error(result.error || 'Unable to load applications.')
      setApplications(result.applications || [])
      setError('')
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load applications.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadApplications()
    const timer = window.setInterval(() => void loadApplications(), 30000)
    return () => window.clearInterval(timer)
  }, [loadApplications])

  const underReviewCount = applications.filter((application) => application.status === 'Under Review').length
  const shortlistedCount = applications.filter((application) => application.status === 'Shortlisted').length
  const interviewingCount = applications.filter((application) => application.status === 'Interviewing').length
  const offerCount = applications.filter((application) => application.status === 'Offer Extended').length
  const rejectedCount = applications.filter((application) => application.status === 'Rejected').length
  const statusClass = (status: string) => `admin-application-status admin-application-status--${status.toLowerCase().replaceAll(' ', '-')}`

  return (
    <section className="admin-dashboard__main admin-reviews-page">
      <header className="admin-reviews-header">
        <div>
          <p className="eyebrow">People &amp; culture</p>
          <h1>Internship applications</h1>
          <p>Applications fetched live from the Google Sheet.</p>
        </div>
        <div className="admin-reviews-header__links">
          <button type="button" className="admin-reviews-back" onClick={() => void loadApplications()}>↻ Refresh</button>
          <a className="admin-reviews-back" href="/admin">← Dashboard</a>
          <a className="admin-reviews-back" href="/internship">Public form →</a>
        </div>
      </header>

      <section className="admin-review-summary">
        <div><strong>{applications.length}</strong><span>Total applications</span></div>
        <div><strong>{underReviewCount}</strong><span>Under review</span></div>
        <div><strong>{shortlistedCount}</strong><span>Shortlisted</span></div>
        <div><strong>{interviewingCount}</strong><span>Interviewing</span></div>
        <div><strong>{offerCount}</strong><span>Offer extended</span></div>
        <div><strong>{rejectedCount}</strong><span>Rejected</span></div>
      </section>

      <section className="admin-review-list">
        <h2>Submitted applications</h2>
        {loading && <p className="admin-review-empty">Loading applications from Google Sheets…</p>}
        {!loading && error && <p className="admin-review-empty">{error}</p>}
        {!loading && !error && applications.length === 0 && <p className="admin-review-empty">No internship applications have been submitted yet.</p>}
        {!loading && !error && applications.slice().reverse().map((application) => (
          <article className="admin-review-card admin-application-card" key={application.id}>
            <div className="admin-review-card__meta">
              <strong>{application.id} · {application.name}</strong>
              <span>{application.email}</span>
              <span>{application.phone}</span>
              <span>{application.practiceArea}</span>
              <span className={statusClass(application.status)}>{application.status}</span>
            </div>
            <p>{application.coverLetter || 'No cover letter was provided.'}</p>
            <div className="admin-application-details">
              <span>Submitted: {application.submittedAt ? new Date(application.submittedAt).toLocaleDateString('en-IN') : '—'}</span>
              {application.resumeUrl ? <a href={application.resumeUrl} target="_blank" rel="noreferrer">View CV: {application.resumeName}</a> : <span>CV: {application.resumeName}</span>}
            </div>
          </article>
        ))}
      </section>
    </section>
  )
}
