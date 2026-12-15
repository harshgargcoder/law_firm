'use client'

import Image from 'next/image'
import Link from 'next/link'
import { FormEvent, useState } from 'react'
import { useRouter } from 'next/navigation'
import '@/app/admin/admin.css'

export default function AdminLoginPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    const response = await fetch('/api/admin/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }),
    })
    const result = await response.json() as { error?: string }
    if (!response.ok) {
      setError(result.error || 'Unable to sign in.')
      setLoading(false)
      return
    }
    router.replace('/admin')
  }

  return (
    <main className="admin-login-page">
      <div className="admin-login-bg" aria-hidden="true">
        <Image
          src="/images/admin-login-bg.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          style={{ objectFit: 'cover', objectPosition: 'center' }}
        />
      </div>
      <div className="admin-login-overlay" aria-hidden="true" />
      <div className="admin-login-watermark" aria-hidden="true">
        <Image
          src="/images/shivam-kumar-law-office-logo.webp"
          alt=""
          width={491}
          height={625}
          priority
          style={{ width: 'min(92vw, 720px)', height: 'auto' }}
        />
      </div>
      <form className="admin-login-card" onSubmit={submit}>
        <div className="admin-login-brand">
          <Image
            src="/images/shivam-kumar-law-office-logo.webp"
            alt="Shivam Kumar Law Office"
            width={491}
            height={625}
            priority
            style={{ width: '38px', height: 'auto' }}
          />
          <div>
            <p className="eyebrow">Shivam Kumar Law Office</p>
            <span>Admin Portal</span>
          </div>
        </div>

        <h1>Welcome back</h1>
        <p className="admin-login-subtitle">
          Enter your admin password to review client feedback and internship applications.
        </p>

        <label htmlFor="admin-password">Admin password</label>
        <div className="admin-login-input-wrap">
          <svg className="admin-login-lock" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <rect x="4" y="11" width="16" height="10" rx="2.5" />
            <path d="M8 11V7a4 4 0 1 1 8 0v4" />
          </svg>
          <input
            id="admin-password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter password"
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            className="admin-login-toggle"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>

        {error && <div className="admin-login-error" role="alert">{error}</div>}

        <button className="admin-login-submit" type="submit" disabled={loading}>
          {loading ? 'Signing in…' : 'Sign in to workspace'}
        </button>

        <div className="admin-login-footer">
          <Link href="/">← Return to website</Link>
        </div>
      </form>
    </main>
  )
}
