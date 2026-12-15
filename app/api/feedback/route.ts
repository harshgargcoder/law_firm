import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { ADMIN_SESSION_COOKIE, isValidAdminSession } from '@/lib/admin-auth'

async function requireAdmin() {
  const cookieStore = await cookies()
  return isValidAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)
}

export async function GET(request: Request) {
  const isAdmin = new URL(request.url).searchParams.get('admin') === '1'
  if (isAdmin && !(await requireAdmin())) return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 })
  const url = process.env.GOOGLE_SHEETS_WEBHOOK_URL
  const token = process.env.GOOGLE_SHEETS_READ_TOKEN
  if (!url || !token) return NextResponse.json({ error: 'Google Sheets is not configured.' }, { status: 503 })
  try {
    const resource = isAdmin ? 'feedback-admin' : 'feedback-public'
    const response = await fetch(`${url}?resource=${resource}&token=${encodeURIComponent(token)}`, { cache: 'no-store' })
    const result = await response.json() as { ok?: boolean; feedback?: unknown[]; error?: string }
    if (!response.ok || result.ok !== true) throw new Error(result.error || 'Unable to load feedback.')
    return NextResponse.json({ feedback: result.feedback || [] })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to load feedback.' }, { status: 502 })
  }
}

export async function POST(request: Request) {
  return sendFeedback_(request, 'create', false)
}

export async function PATCH(request: Request) {
  return sendFeedback_(request, 'update', true)
}

export async function DELETE(request: Request) {
  return sendFeedback_(request, 'delete', true)
}

async function sendFeedback_(request: Request, action: string, adminOnly: boolean) {
  if (adminOnly && !(await requireAdmin())) return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 })
  const url = process.env.GOOGLE_SHEETS_WEBHOOK_URL
  if (!url) return NextResponse.json({ error: 'Google Sheets is not configured.' }, { status: 503 })
  const body = await request.json() as Record<string, unknown>
  const forwardedAction = adminOnly && body.action === 'reject' ? 'reject' : action
  const response = await fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...body, type: 'feedback', action: forwardedAction, adminToken: adminOnly ? process.env.GOOGLE_SHEETS_READ_TOKEN : undefined }),
    cache: 'no-store',
  })
  const result = await response.json() as { ok?: boolean; error?: string }
  if (!response.ok || result.ok !== true) return NextResponse.json({ error: result.error || 'Unable to save feedback.' }, { status: 502 })
  revalidatePath('/blog')
  return NextResponse.json({ ok: true })
}
