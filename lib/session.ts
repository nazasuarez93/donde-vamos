import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Group, Profile } from '@/lib/types';

/**
 * Devuelve el cliente, el usuario, su perfil y su grupo activo.
 * Sin sesión redirige al login; sin grupo, a la bienvenida (salvo allowNoGroup).
 */
export async function getSession(opts: { allowNoGroup?: boolean } = {}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url, is_member, current_group_id')
    .eq('id', user.id)
    .single<Profile>();

  let group: Group | null = null;
  if (profile?.current_group_id) {
    const { data } = await supabase.from('groups').select('id, name').eq('id', profile.current_group_id).maybeSingle<Group>();
    group = data ?? null;
  }
  if (!group && !opts.allowNoGroup) redirect('/bienvenida');

  return { supabase, user, profile, group, isMember: Boolean(profile) };
}
