import { createHmac, timingSafeEqual } from 'node:crypto'

export const ADMIN_SESSION_COOKIE = 'sklo_admin_session'

function getSessionSecret() {
  return process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD || ''
}

export function createAdminSession() {
  const expiresAt = Date.now() + 8 * 60 * 60 * 1000
  const payload = String(expiresAt)
  const signature = createHmac('sha256', getSessionSecret()).update(payload).digest('hex')
  return `${payload}.${signature}`
}

export function isValidAdminSession(value: string | undefined) {
  if (!value || !getSessionSecret()) return false
  const [expiresAt, signature] = value.split('.')
  if (!expiresAt || !signature || Number(expiresAt) < Date.now()) return false
  const expected = createHmac('sha256', getSessionSecret()).update(expiresAt).digest('hex')
  if (signature.length !== expected.length) return false
  return timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
}

export function isAdminPasswordValid(password: string) {
  const configuredPassword = process.env.ADMIN_PASSWORD
  if (!configuredPassword || password.length !== configuredPassword.length) return false
  return timingSafeEqual(Buffer.from(password), Buffer.from(configuredPassword))
}
