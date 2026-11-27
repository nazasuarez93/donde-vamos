import { NextResponse, type NextRequest } from 'next/server';
import { requireMember } from '@/lib/require-member';
import { searchPlaces } from '@/lib/google-places';

export async function GET(request: NextRequest) {
  const denied = await requireMember();
  if (denied) return denied;
  const q = request.nextUrl.searchParams.get('q')?.trim();
  if (!q || q.length < 3) return NextResponse.json({ results: [] });
  if (!process.env.GOOGLE_PLACES_API_KEY) return NextResponse.json({ error: 'sin_clave' }, { status: 503 });
  try {
    return NextResponse.json({ results: await searchPlaces(q.slice(0, 200)) });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'google' }, { status: 502 });
  }
}
