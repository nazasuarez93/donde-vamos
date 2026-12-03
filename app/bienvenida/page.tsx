import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import Presentacion from '@/components/Presentacion';
import CreateGroupForm from '@/components/CreateGroupForm';
import EnterGroupButton from '@/components/EnterGroupButton';
import SignOutButton from '@/components/SignOutButton';
import type { Group } from '@/lib/types';
import Ilus from '@/components/Ilus';

export const dynamic = 'force-dynamic';

export default async function WelcomePage() {
  const { supabase, user, profile, group } = await getSession({ allowNoGroup: true });
  if (group) redirect('/');

  const { data: rows } = await supabase.from('group_members').select('groups(id, name)').eq('user_id', user.id);
  const groups = (rows ?? [])
    .map((r) => (Array.isArray(r.groups) ? r.groups[0] : r.groups) as Group | null)
    .filter((g): g is Group => Boolean(g));

  return (
    <main className="app" style={{ paddingTop: 24 }}>
      {!profile?.intro_vista_at && <Presentacion />}
      <div style={{ textAlign: 'center' }}>
        <Ilus name="logo" alt="¿Dónde vamos?" style={{ width: 170, margin: '0 auto' }} />
        <h1 style={{ fontSize: 30, margin: '16px 0 6px' }}>¡Hola{profile?.display_name ? `, ${profile.display_name}` : ''}!</h1>
        <p className="muted" style={{ fontSize: 15, margin: 0 }}>
          En ¿Dónde vamos? los lugares se guardan en un grupo: tu pareja, tus amigas, tu familia. Solo quienes están en el grupo los ven.
        </p>
      </div>

      {groups.length > 0 && (
        <div className="card section" style={{ padding: 18 }}>
          <h2 style={{ fontSize: 20 }}>Tus grupos</h2>
          {groups.map((g) => (
            <EnterGroupButton key={g.id} group={g} />
          ))}
        </div>
      )}

      <div className="card section" style={{ padding: 18 }}>
        <h2 style={{ fontSize: 20 }}>Crear un grupo</h2>
        <CreateGroupForm />
      </div>

      <div className="card section" style={{ padding: 18 }}>
        <h2 style={{ fontSize: 20 }}>¿Te invitaron?</h2>
        <p className="muted" style={{ margin: 0 }}>
          Abrí el link de invitación que te pasaron y te sumás directo a ese grupo.
        </p>
      </div>

      <div className="section">
        <SignOutButton />
      </div>
    </main>
  );
}
