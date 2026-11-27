import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Profile } from '@/lib/types';

/** Devuelve el cliente, el usuario y su perfil. Redirige al login si no hay sesión. */
export async function getSession() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, display_name, whatsapp_phone, avatar_url, is_member')
    .eq('id', user.id)
    .single<Profile>();

  return { supabase, user, profile, isMember: Boolean(profile?.is_member) };
}
