export type ClientFeedback = {
  id: string
  name: string
  email?: string
  matter: string
  message: string
  rating: number
  submittedAt: string
  status: string
}

/**
 * Fetches public client feedback from the Google Sheets webhook with server-side ISR caching.
 */
export async function fetchPublicFeedback(): Promise<{ feedback: ClientFeedback[]; error: string }> {
  const url = process.env.GOOGLE_SHEETS_WEBHOOK_URL
  const token = process.env.GOOGLE_SHEETS_READ_TOKEN
  if (!url || !token) {
    return { feedback: [], error: '' }
  }

  try {
    const response = await fetch(`${url}?resource=feedback-public&token=${encodeURIComponent(token)}`, {
      next: { revalidate: 60 },
    })
    const result = (await response.json()) as { ok?: boolean; feedback?: ClientFeedback[]; error?: string }
    if (!response.ok || result.ok !== true) {
      return { feedback: [], error: result.error || 'Unable to load feedback.' }
    }
    return { feedback: result.feedback || [], error: '' }
  } catch {
    return { feedback: [], error: 'Unable to load feedback.' }
  }
}
