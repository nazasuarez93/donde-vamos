import { NextResponse, type NextRequest } from 'next/server';
import { requireMember } from '@/lib/require-member';
import { getPlaceDetails } from '@/lib/google-places';

export async function GET(request: NextRequest) {
  const denied = await requireMember();
  if (denied) return denied;
  const id = request.nextUrl.searchParams.get('id')?.trim();
  if (!id || !/^[A-Za-z0-9_-]{10,300}$/.test(id)) return NextResponse.json({ error: 'id inválido' }, { status: 400 });
  if (!process.env.GOOGLE_PLACES_API_KEY) return NextResponse.json({ error: 'sin_clave' }, { status: 503 });
  try {
    return NextResponse.json({ place: await getPlaceDetails(id) });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'google' }, { status: 502 });
  }
}
