import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { ADMIN_SESSION_COOKIE, isValidAdminSession } from '@/lib/admin-auth'

export const runtime = 'nodejs'

type ApplicationFromSheet = {
  id: string
  submittedAt: string
  name: string
  email: string
  phone: string
  practiceArea: string
  coverLetter: string
  resumeName: string
  resumeUrl: string
  status: string
}

type InternshipApplication = {
  id: string
  name: string
  email: string
  phone: string
  practiceArea: string
  coverLetter: string
  resumeName: string
  resumeType: string
  resumeBase64: string
}

export async function GET() {
  const cookieStore = await cookies()
  if (!isValidAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 })
  }

  const webhookUrl = process.env.GOOGLE_SHEETS_WEBHOOK_URL
  const readToken = process.env.GOOGLE_SHEETS_READ_TOKEN
  if (!webhookUrl || !readToken) {
    return NextResponse.json({ error: 'Google Sheets read access is not configured.' }, { status: 503 })
  }

  try {
    const response = await fetch(`${webhookUrl}?action=list&token=${encodeURIComponent(readToken)}`, { cache: 'no-store' })
    const result = await response.json() as { ok?: boolean; applications?: ApplicationFromSheet[]; error?: string }
    if (!response.ok || result.ok !== true) {
      return NextResponse.json({ error: result.error || 'Google Sheets could not load applications.' }, { status: 502 })
    }
    return NextResponse.json({ applications: result.applications || [] })
  } catch {
    return NextResponse.json({ error: 'Unable to connect to Google Sheets.' }, { status: 502 })
  }
}

export async function POST(request: Request) {
  const webhookUrl = process.env.GOOGLE_SHEETS_WEBHOOK_URL

  if (!webhookUrl) {
    return NextResponse.json(
      { error: 'Google Sheets is not configured. Add GOOGLE_SHEETS_WEBHOOK_URL to the server environment.' },
      { status: 503 },
    )
  }

  let application: InternshipApplication

  try {
    application = await request.json() as InternshipApplication
  } catch {
    return NextResponse.json({ error: 'Invalid application data.' }, { status: 400 })
  }

  if (!application.name || !application.email || !application.phone || !application.practiceArea || !application.resumeBase64) {
    return NextResponse.json({ error: 'Please complete all required fields.' }, { status: 400 })
  }

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...application,
        submittedAt: new Date().toISOString(),
        status: 'Under Review',
      }),
      cache: 'no-store',
    })

    let result: { ok?: boolean } = {}
    try {
      result = await response.json() as { ok?: boolean }
    } catch {
      // A non-JSON response is handled as a failed upstream request below.
    }

    if (!response.ok || result.ok !== true) {
      return NextResponse.json({ error: 'Google Sheets could not save the application.' }, { status: 502 })
    }

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Unable to connect to Google Sheets.' }, { status: 502 })
  }
}
