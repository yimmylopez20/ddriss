import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;

  
  if (
    path.startsWith('/auth') ||
    path.startsWith('/signin') ||
    path.startsWith('/_next') ||
    path.startsWith('/api')
  ) {
    return NextResponse.next();
  }

  const accessToken = req.cookies.get('accessToken')?.value;
  const refreshToken = req.cookies.get('refreshToken')?.value;

  
  if (!accessToken && !refreshToken) {
    return NextResponse.redirect(new URL('/signin', req.url));
  }


  return NextResponse.next();
}

export const config = {
  matcher: [
    '/',
    '/user/dashboard/actions/:path*',
    '/user/dashboard/:path*',
    '/roles/dashboard/:path*',
    '/supplies/dashboard/:path*',
    '/divisions/dashboard/:path*',
    '/demandAverages/dashboard/:path*',
    '/demandAverages/dashboard/:path*',
    '/batch/dashboard/:path*',
    '/stock/dashboard/:path*',
    '/movements/dashboard/:path*',
    '/requestAdmin/dashboard/:path*',
    '/request/dashboard/:path*',
    '/entries/dashboard/:path*',
    '/branches/dashboard/:path*',
    '/log/dashboard/:path*',
    '/request/dashboard/:path*',
    '/request/dashboard/:path*',
    '/requestAdmin/dashboard/:path*'
  ],
};