import { getSession } from '@/lib/session';
import Topbar from '@/components/Topbar';
import BottomNav from '@/components/BottomNav';
import ProfileForm from '@/components/ProfileForm';
import SignOutButton from '@/components/SignOutButton';
import GroupPanel from '@/components/GroupPanel';
import BotSection from '@/components/BotSection';
import ThemePicker from '@/components/ThemePicker';
import StylePicker from '@/components/StylePicker';
import type { BotStatus } from '@/lib/bot';
import type { Group } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  const { supabase, user, profile, group } = await getSession();
  if (!profile || !group) return null;

  const [{ data: myGroups }, { data: memberRows }, { data: invite }, { data: phone }, { data: bot }] = await Promise.all([
    supabase.from('group_members').select('joined_at, groups(id, name)').eq('user_id', user.id).order('joined_at'),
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
    supabase.rpc('my_phone'),
    supabase.rpc('my_bot_status'),
  ]);

  const ids = (memberRows ?? []).map((m) => m.user_id);
  const { data: people } = ids.length ? await supabase.from('profiles').select('id, display_name').in('id', ids) : { data: [] };
  const nameOf = new Map((people ?? []).map((p) => [p.id, p.display_name ?? 'Sin nombre']));
  const members = (memberRows ?? []).map((m) => ({
    id: m.user_id,
    name: nameOf.get(m.user_id) ?? 'Sin nombre',
    role: m.role as 'admin' | 'miembro',
    isMe: m.user_id === user.id,
  }));
  const groups = (myGroups ?? [])
    .map((r) => (Array.isArray(r.groups) ? r.groups[0] : r.groups) as Group | null)
    .filter((g): g is Group => Boolean(g));
  const isAdmin = members.some((m) => m.isMe && m.role === 'admin');

  return (
    <main className="app">
      <Topbar />
      <h1 style={{ fontSize: 28, marginBottom: 6 }}>Tu perfil</h1>
      <p className="muted" style={{ marginTop: 0 }}>{user.email}</p>

      <div className="card" style={{ padding: 18 }}>
        <GroupPanel group={group} groups={groups} members={members} isAdmin={isAdmin} inviteToken={invite?.token ?? null} />
      </div>

      <div className="section">
        <div className="card" style={{ padding: 18 }}>
          <BotSection status={(bot as BotStatus | null) ?? { has_phone: false, linked: false }} />
        </div>
      </div>
      <div className="section">
        <div className="card" style={{ padding: 18 }}>
          <StylePicker />
        </div>
      </div>
      <div className="section">
        <div className="card" style={{ padding: 18 }}>
          <ThemePicker />
        </div>
      </div>
      <div className="section">
        <div className="card" style={{ padding: 18 }}>
          <ProfileForm profile={profile} phone={(phone as string | null) ?? null} />
        </div>
      </div>
      <div className="section">
        <SignOutButton />
      </div>
      <BottomNav active="perfil" />
    </main>
  );
}
