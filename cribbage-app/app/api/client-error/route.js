import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const { isGlobal } = await request.json();
    console.error('[CLIENT-ERROR]', isGlobal === true ? 'global' : 'page');
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
