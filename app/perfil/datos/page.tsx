import { getSession } from '@/lib/session';
import Topbar from '@/components/Topbar';
import BottomNav from '@/components/BottomNav';
import ProfileForm from '@/components/ProfileForm';
import FotoPerfil from '@/components/FotoPerfil';

export const dynamic = 'force-dynamic';

export default async function DatosPage() {
  const { supabase, user, profile } = await getSession();
  if (!profile) return null;
  const { data: phone } = await supabase.rpc('my_phone');
  const nombre = profile.display_name || 'Sin nombre';
  const iniciales = nombre.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <main className="app">
      <Topbar backHref="/perfil" backLabel="Perfil" />
      <h1 className="pantalla-titulo">Mis datos</h1>
      <p className="muted" style={{ margin: '2px 0 14px' }}>Con estos datos te ve tu grupo y te reconoce el bot.</p>
      <FotoPerfil userId={user.id} foto={profile.avatar_url ?? null} iniciales={iniciales} />
      <div className="card" style={{ padding: 18 }}>
        <ProfileForm profile={profile} phone={(phone as string | null) ?? null} />
        <label className="field" style={{ marginTop: 14 }}>
          Mail
          <input className="input" value={user.email ?? ''} readOnly disabled />
        </label>
      </div>
      <BottomNav active="perfil" />
    </main>
  );
}
