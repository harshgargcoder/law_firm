import { NextRequest, NextResponse } from 'next/server'

const ADMIN_SESSION_COOKIE = 'sklo_admin_session'

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const isPrefetch =
    request.headers.get('purpose') === 'prefetch' ||
    request.headers.has('next-router-prefetch')

  if (isPrefetch || request.method !== 'GET') {
    return NextResponse.next()
  }

  const normalizedPath = pathname.replace(/\/+$/, '') || '/'
  if (normalizedPath !== '/admin' && normalizedPath.endsWith('/admin')) {
    const url = request.nextUrl.clone()
    url.pathname = '/admin'
    url.search = ''
    return NextResponse.redirect(url)
  }

  const response = NextResponse.next()
  if (request.cookies.has(ADMIN_SESSION_COOKIE) && !pathname.startsWith('/admin')) {
    response.cookies.set(ADMIN_SESSION_COOKIE, '', {
      httpOnly: true,
      expires: new Date(0),
      path: '/',
    })
  }

  return response
}

export const config = {
  matcher: ['/((?!api|_next|images|favicon.ico|.*\\..*).*)'],
}
