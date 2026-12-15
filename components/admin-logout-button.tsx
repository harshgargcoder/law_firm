'use client'

import { useState } from 'react'

export function AdminLogoutButton({ className = 'admin-logout-btn' }: { className?: string }) {
  const [loggingOut, setLoggingOut] = useState(false)

  const handleLogout = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await fetch('/api/admin/logout', { method: 'POST' })
    } finally {
      window.location.assign('/')
    }
  }

  return (
    <button
      type="button"
      className={className}
      onClick={() => void handleLogout()}
      disabled={loggingOut}
    >
      {loggingOut ? 'Logging out…' : 'Logout'}
    </button>
  )
}
