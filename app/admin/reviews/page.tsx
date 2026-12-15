'use client'

import { useCallback, useEffect, useState } from 'react'

type Feedback = { id: string; name: string; email: string; matter: string; message: string; rating: number; submittedAt: string; status: string }

const statuses = ['New', 'In Review', 'Resolved', 'Rejected']

export default function AdminReviewsPage() {
  const [items, setItems] = useState<Feedback[]>([])
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState<Partial<Feedback>>({})
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const response = await fetch('/api/feedback?admin=1', { cache: 'no-store' })
    const result = await response.json() as { feedback?: Feedback[]; error?: string }
    if (!response.ok) { setError(result.error || 'Unable to load feedback.'); return }
    setItems(result.feedback || [])
    setError('')
  }, [])

  useEffect(() => { void load() }, [load])

  const saveEdit = async () => {
    const response = await fetch('/api/feedback', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: editing, ...draft }) })
    if (!response.ok) { setError('Feedback update nahi ho paya.'); return }
    setEditing(null)
    await load()
  }

  const remove = async (id: string) => {
    if (!window.confirm('Is feedback ko delete karna hai?')) return
    const response = await fetch('/api/feedback', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) })
    if (!response.ok) { setError('Feedback delete nahi ho paya.'); return }
    await load()
  }

  return <section className="admin-dashboard__main admin-reviews-page admin-feedback-page">
    <header className="admin-reviews-header admin-feedback-header"><div><p className="eyebrow">People &amp; culture</p><h1>Client feedback</h1><p>Manage reviews from the Client Feedback Google Sheet.</p></div><div className="admin-reviews-header__links"><button className="admin-reviews-back" type="button" onClick={() => void load()}>↻ Refresh</button><a className="admin-reviews-back" href="/admin">← Dashboard</a><a className="admin-reviews-back" href="/blog">View Blog →</a></div></header>
    {error && <p className="feedback-load-error">{error}</p>}
    <section className="feedback-admin-summary"><article><span>All reviews</span><strong>{items.length}</strong></article><article><span>New</span><strong>{items.filter((item) => item.status === 'New').length}</strong></article><article><span>In review</span><strong>{items.filter((item) => item.status === 'In Review').length}</strong></article><article><span>Resolved</span><strong>{items.filter((item) => item.status === 'Resolved').length}</strong></article></section>
    <section className="feedback-admin-list"><div className="feedback-admin-list__heading"><div><p className="eyebrow">Google Sheet records</p><h2>All client feedback</h2></div><span>{items.length} total</span></div>
      {items.length === 0 ? <p className="admin-review-empty">No feedback found in Google Sheets.</p> : items.slice().reverse().map((item) => <article className="feedback-admin-card" key={item.id}>
        {editing === item.id ? <div className="feedback-edit-form"><div className="feedback-edit-form__title"><strong>Edit feedback</strong><span>{item.id}</span></div><label>Full name<input value={draft.name || ''} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></label><label>Matter type<input value={draft.matter || ''} onChange={(event) => setDraft({ ...draft, matter: event.target.value })} /></label><label>Rating<select value={draft.rating || 5} onChange={(event) => setDraft({ ...draft, rating: Number(event.target.value) })}>{[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} stars</option>)}</select></label><label>Status<select value={draft.status || 'New'} onChange={(event) => setDraft({ ...draft, status: event.target.value })}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label><label className="feedback-edit-form__full">Feedback message<textarea value={draft.message || ''} onChange={(event) => setDraft({ ...draft, message: event.target.value })} /></label><div className="feedback-admin-actions"><button className="feedback-action feedback-action--save" type="button" onClick={() => void saveEdit()}>Save changes</button><button className="feedback-action feedback-action--cancel" type="button" onClick={() => setEditing(null)}>Cancel</button></div></div> : <><header className="feedback-admin-card__header"><div className="feedback-admin-card__identity"><span className="feedback-admin-card__avatar">{getInitials(item.name)}</span><div><strong>{item.name}</strong><small>{item.email}</small></div></div><span className={`feedback-status feedback-status--${item.status.toLowerCase().replaceAll(' ', '-')}`}>{item.status}</span></header><div className="feedback-admin-card__meta"><span>{item.id}</span><span>{item.matter}</span><span>{'★'.repeat(item.rating)}<em>/ 5</em></span><span>{formatDate(item.submittedAt)}</span></div><blockquote>“{item.message}”</blockquote><footer className="feedback-admin-actions"><button className="feedback-action feedback-action--edit" type="button" onClick={() => { setEditing(item.id); setDraft(item) }}>Edit feedback</button><button className="feedback-action feedback-action--delete" type="button" onClick={() => void remove(item.id)}>Delete</button></footer></>}
      </article>)}
    </section>
  </section>
}

function getInitials(name: string) { return name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() }
function formatDate(value: string) { return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) }
