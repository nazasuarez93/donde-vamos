import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/** Vuelve a sortear un lugar pendiente del grupo (sin repetir el que se acaba de mostrar). */
export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL('/login', req.url));
  const no = req.nextUrl.searchParams.get('no');
  const { data } = await supabase.from('places').select('id').eq('status', 'pendiente');
  const opciones = (data ?? []).filter((p) => p.id !== no);
  if (!opciones.length) return NextResponse.redirect(new URL(no ? `/lugares/${no}?sorpresa=1` : '/', req.url));
  const elegido = opciones[Math.floor(Math.random() * opciones.length)];
  return NextResponse.redirect(new URL(`/lugares/${elegido.id}?sorpresa=1`, req.url));
}
