'use client';

import { createClient } from '@/lib/supabase/client';

type Flag = 'intro_vista_at' | 'guia_vista_at' | 'pasos_ocultos_at' | 'app_instalada_at';

/** Marca en el perfil que la persona ya vio / hizo algo del primer ingreso. */
export async function marcar(flag: Flag) {
  const supabase = createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return;
  await supabase.from('profiles').update({ [flag]: new Date().toISOString() }).eq('id', id);
}
