'use client'

import { FormEvent, useEffect, useState } from 'react'
import type { ClientFeedback } from '@/lib/feedback'

export type { ClientFeedback }

export function readFeedback(): ClientFeedback[] {
  return []
}

export function ClientFeedbackSection({
  initialFeedback = [],
  initialError = '',
}: {
  initialFeedback?: ClientFeedback[]
  initialError?: string
} = {}) {
  const [feedback, setFeedback] = useState<ClientFeedback[]>(initialFeedback)
  const [loadError, setLoadError] = useState(initialError)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const loadFeedback = async () => {
    try {
      const response = await fetch('/api/feedback', { cache: 'no-store' })
      const result = await response.json() as { feedback?: ClientFeedback[]; error?: string }
      if (!response.ok) throw new Error(result.error || 'Unable to load reviews.')
      setFeedback(result.feedback || [])
      setLoadError('')
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Unable to load reviews.')
    }
  }

  useEffect(() => {
    if (initialFeedback.length === 0 && !initialError) {
      void loadFeedback()
    }
  }, [initialFeedback.length, initialError])

  const visibleFeedback = feedback.filter((item) => item.status !== 'Deleted' && item.status !== 'Rejected' && item.name.trim() && item.message.trim())
  const averageRating = visibleFeedback.length ? visibleFeedback.reduce((total, item) => total + item.rating, 0) / visibleFeedback.length : 0
  const ratingCounts = [5, 4, 3, 2, 1].map((rating) => ({ rating, count: visibleFeedback.filter((item) => item.rating === rating).length }))

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setIsSubmitting(true)
    let response: Response
    try {
      response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: String(form.get('name') || '').trim(), email: String(form.get('email') || '').trim(),
          matter: String(form.get('matter') || '').trim(), message: String(form.get('message') || '').trim(),
          rating: Number(form.get('rating') || 5), submittedAt: new Date().toISOString(),
        }),
      })
    } catch {
      setLoadError('Review save nahi ho paya. Please try again.')
      setIsSubmitting(false)
      return
    }
    if (!response.ok) {
      setLoadError('Review save nahi ho paya. Please try again.')
      setIsSubmitting(false)
      return
    }
    await loadFeedback()
    setShowConfirmation(true)
    formElement.reset()
    setIsSubmitting(false)
  }

  return (
    <>
      <section className="section section-card feedback-section">
        <div className="section-card__header"><p className="eyebrow">Client reviews</p><h3>Trusted by clients. Measured by experience.</h3><p>Read what clients say about working with Shivam Kumar Law Office.</p></div>
        {loadError && <p className="feedback-load-error">{loadError}</p>}
        <div className="reviews-overview">
          <div className="reviews-overview__score"><strong>{averageRating.toFixed(1)}</strong><div className="feedback-stars">★★★★★</div><span>{visibleFeedback.length} client reviews</span></div>
          <div className="reviews-overview__bars">{ratingCounts.map(({ rating, count }) => <div className="rating-row" key={rating}><span>{rating}</span><span className="rating-row__star">★</span><span className="rating-row__track"><span style={{ width: `${visibleFeedback.length ? (count / visibleFeedback.length) * 100 : 0}%` }} /></span><small>{count}</small></div>)}</div>
        </div>
        <div className="feedback-grid">
          {visibleFeedback.map((item) => <article className="feedback-card" key={item.id}><header className="feedback-card__header"><span className="feedback-card__avatar">{getInitials(item.name)}</span><div><strong>{item.name}</strong><small>{formatReviewDate(item.submittedAt)}</small></div><span className="feedback-card__verified">✓</span></header><div className="feedback-stars" aria-label={`${item.rating} out of 5 stars`}>★★★★★</div><p>“{item.message}”</p><footer><span>{item.matter}</span></footer></article>)}
        </div>
      </section>

      <section className="section feedback-form-section">
        <div className="feedback-form-copy"><p className="eyebrow">Share your experience</p><h3>Leave a Google-style review.</h3><p>Tell future clients about your experience with the office. Your review will appear on this page after submission.</p></div>
        <form className="feedback-form" onSubmit={handleSubmit}><label>Name<input name="name" required placeholder="Your name" /></label><label>Email<input name="email" type="email" required placeholder="you@example.com" /></label><label>Matter type<select name="matter" defaultValue="Corporate Law" required><option value="Corporate Law">Corporate Law</option><option value="Contract Review">Contract Review</option><option value="IP & Trademark">IP &amp; Trademark</option><option value="Employment Law">Employment Law</option><option value="Real Estate">Real Estate</option></select></label><label>Rating<select name="rating" defaultValue="5"><option value="5">5 - Excellent</option><option value="4">4 - Very good</option><option value="3">3 - Good</option><option value="2">2 - Fair</option><option value="1">1 - Poor</option></select></label><label className="feedback-form__full">Your feedback<textarea name="message" required rows={5} placeholder="Tell us about your experience" /></label><button className="button button--gold" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Posting review...' : 'Post your review'}</button></form>
      </section>

      {showConfirmation && <div className="feedback-modal-backdrop" role="presentation" onClick={() => setShowConfirmation(false)}><div className="feedback-modal" role="dialog" aria-modal="true" aria-labelledby="feedback-modal-title" onClick={(event) => event.stopPropagation()}><span className="feedback-modal__icon" aria-hidden="true">✓</span><p className="eyebrow">Review published</p><h3 id="feedback-modal-title">Your review is live.</h3><p>Thank you for sharing your experience. Your review is now visible on the Blogs page.</p><button className="button button--gold" type="button" onClick={() => setShowConfirmation(false)}>Done</button></div></div>}
    </>
  )
}

function getInitials(name: string) { return name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() }
function formatReviewDate(value: string) { return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) }
