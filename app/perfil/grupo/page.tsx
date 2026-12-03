import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import Topbar from '@/components/Topbar';
import BottomNav from '@/components/BottomNav';
import GroupDetail from '@/components/GroupDetail';

export const dynamic = 'force-dynamic';

/** Grupo activo. Si se abre otro grupo (?id=), primero pasa a ser el activo. */
export default async function GrupoPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { supabase, user, group } = await getSession();
  if (!group) return null;
  const { id } = await searchParams;
  if (id && id !== group.id) {
    await supabase.rpc('set_current_group', { p_group: id });
    redirect('/perfil/grupo');
  }

  const [{ data: memberRows }, { data: invite }] = await Promise.all([
    supabase.from('group_members').select('user_id, role, joined_at').eq('group_id', group.id).order('joined_at'),
    supabase
      .from('group_invites')
      .select('token')
      .eq('group_id', group.id)
      .eq('is_active', true)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  const ids = (memberRows ?? []).map((m) => m.user_id);
  const { data: people } = ids.length ? await supabase.from('profiles').select('id, display_name, avatar_url').in('id', ids) : { data: [] };
  const nameOf = new Map((people ?? []).map((p) => [p.id, p.display_name ?? 'Sin nombre']));
  const fotoOf = new Map((people ?? []).map((p) => [p.id, (p.avatar_url as string | null) ?? null]));
  const members = (memberRows ?? []).map((m) => ({
    id: m.user_id,
    name: nameOf.get(m.user_id) ?? 'Sin nombre',
    role: m.role as 'admin' | 'miembro',
    isMe: m.user_id === user.id,
    foto: fotoOf.get(m.user_id) ?? null,
  }));
  const isAdmin = members.some((m) => m.isMe && m.role === 'admin');

  return (
    <main className="app">
      <Topbar backHref="/perfil" backLabel="Perfil" />
      <GroupDetail group={group} members={members} isAdmin={isAdmin} inviteToken={invite?.token ?? null} />
      <BottomNav active="perfil" />
    </main>
  );
}
