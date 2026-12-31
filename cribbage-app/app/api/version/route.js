import { NextResponse } from 'next/server';
import { APP_VERSION, RELEASE_NOTE } from '@/lib/version';

export async function GET(request) {
  // b236 polls without a client version and forces a reload on any mismatch.
  // Give those open tabs a neutral response. Direct navigation and versioned
  // checks still report the release, and fresh visits load the new bundle.
  if (!request.nextUrl.searchParams.has('client') &&
      request.headers.get('sec-fetch-dest') !== 'document' &&
      (request.headers.has('referer') || request.headers.has('sec-fetch-mode') ||
       request.headers.get('user-agent')?.includes('Mozilla/'))) {
    return NextResponse.json({ currentVersion: APP_VERSION }, {
      headers: { 'Cache-Control': 'no-store' }
    });
  }
  return NextResponse.json({
    version: APP_VERSION,
    releaseNote: RELEASE_NOTE
  }, { headers: { 'Cache-Control': 'no-store' } });
}
