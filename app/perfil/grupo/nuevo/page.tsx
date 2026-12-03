import { getSession } from '@/lib/session';
import Topbar from '@/components/Topbar';
import BottomNav from '@/components/BottomNav';
import CreateGroupForm from '@/components/CreateGroupForm';

export const dynamic = 'force-dynamic';

export default async function NuevoGrupoPage() {
  await getSession();
  return (
    <main className="app">
      <Topbar backHref="/perfil" backLabel="Perfil" />
      <h1 className="pantalla-titulo">Crear o sumarme</h1>
      <p className="muted" style={{ margin: '2px 0 16px' }}>Podés tener varios grupos: con tu pareja, tus amigos, la familia…</p>
      <section className="card" style={{ padding: 18 }}>
        <h2 style={{ fontSize: 17, marginBottom: 10 }}>Crear un grupo nuevo</h2>
        <CreateGroupForm />
      </section>
      <section className="card section" style={{ padding: 18 }}>
        <h2 style={{ fontSize: 17 }}>Sumarme a un grupo</h2>
        <p className="muted" style={{ margin: '6px 0 0' }}>
          Pedile a alguien del grupo que te mande el link de invitación (lo encuentra en Perfil → su grupo → Invitar) y abrilo desde este celular.
        </p>
      </section>
      <BottomNav active="perfil" />
    </main>
  );
}
