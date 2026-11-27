import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/** Para rutas de API: devuelve una respuesta de error si no es miembro, o null si puede seguir. */
export async function requireMember() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  const { data } = await supabase.from('profiles').select('is_member').eq('id', user.id).single();
  if (!data?.is_member) return NextResponse.json({ error: 'Sin acceso' }, { status: 403 });
  return null;
}
