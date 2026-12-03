import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Group, Profile } from '@/lib/types';

/**
 * Devuelve el cliente, el usuario, su perfil y su grupo activo.
 * Sin sesión redirige al login; sin grupo, a la bienvenida (salvo allowNoGroup).
 *
 * Rápido: la sesión se valida con getClaims (verifica la firma del token sin ir al
 * servidor de Auth cuando el proyecto usa claves asimétricas) y el perfil con su grupo
 * se traen en una sola consulta.
 */
export async function getSession(opts: { allowNoGroup?: boolean } = {}) {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  if (!claims?.sub) redirect('/login');
  const user = { id: claims.sub as string, email: (claims.email as string | undefined) ?? undefined };

  const { data } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url, is_member, current_group_id, intro_vista_at, guia_vista_at, pasos_ocultos_at, app_instalada_at, grupo_activo:groups!profiles_current_group_id_fkey(id, name)')
    .eq('id', user.id)
    .maybeSingle();
  const { grupo_activo, ...profile } = (data ?? {}) as Profile & { grupo_activo?: Group | Group[] | null };
  const group = (Array.isArray(grupo_activo) ? grupo_activo[0] : grupo_activo) ?? null;
  if (!group && !opts.allowNoGroup) redirect('/bienvenida');

  return { supabase, user, profile: data ? (profile as Profile) : null, group, isMember: Boolean(data) };
}
