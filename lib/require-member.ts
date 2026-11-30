import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/** Para rutas de API: error si no hay sesión o grupo activo; null si puede seguir. */
export async function requireMember() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  const { data: group } = await supabase.rpc('current_group');
  if (!group) return NextResponse.json({ error: 'Sin grupo' }, { status: 403 });
  return null;
}
