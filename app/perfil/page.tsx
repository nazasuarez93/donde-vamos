import { getSession } from '@/lib/session';
import Topbar from '@/components/Topbar';
import BottomNav from '@/components/BottomNav';
import SignOutButton from '@/components/SignOutButton';
import Fila from '@/components/Fila';
import Icono from '@/components/Icono';
import Link from 'next/link';
import type { BotStatus } from '@/lib/bot';
import type { Group } from '@/lib/types';
import EstiloResumen from '@/components/EstiloResumen';
import VerGuiaDeNuevo from '@/components/VerGuiaDeNuevo';

export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  const { supabase, user, profile, group } = await getSession();
  if (!profile || !group) return null;

  const [{ data: myGroups }, { data: bot }, { data: esAdmin }] = await Promise.all([
    supabase.from('group_members').select('role, joined_at, groups(id, name)').eq('user_id', user.id).order('joined_at'),
    supabase.rpc('my_bot_status'),
    supabase.rpc('is_app_admin'),
  ]);
  const { count: nuevos } = esAdmin
    ? await supabase.from('error_reports').select('id', { count: 'exact', head: true }).eq('status', 'nuevo')
    : { count: 0 };
  const grupos = (myGroups ?? [])
    .map((r) => ({ role: r.role as string, g: (Array.isArray(r.groups) ? r.groups[0] : r.groups) as Group | null }))
    .filter((x): x is { role: string; g: Group } => Boolean(x.g));
  const { data: cuentas } = grupos.length
    ? await supabase.from('group_members').select('group_id').in('group_id', grupos.map((x) => x.g.id))
    : { data: [] };
  const cuantos = new Map<string, number>();
  for (const c of cuentas ?? []) cuantos.set(c.group_id, (cuantos.get(c.group_id) ?? 0) + 1);
  const status = (bot as BotStatus | null) ?? { has_phone: false, linked: false };
  const nombre = profile.display_name || 'Sin nombre';
  const iniciales = nombre.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const colores = ['var(--menta)', 'var(--lila)', 'var(--rosa)'];

  return (
    <main className="app">
      <Topbar seccion="Perfil" titulo={['todo sobre', 'vos']} />

      <Link href="/perfil/datos" className="perfil-yo" aria-label="Editar mis datos">
        <span className="perfil-av">{profile?.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={profile.avatar_url} alt="" />
        ) : iniciales}</span>
        <span className="perfil-yo-txt">
          <b>{nombre}</b>
          <small>{user.email}</small>
        </span>
        <span className="boton-circulo" aria-hidden="true"><Icono name="lapiz" size={17} /></span>
      </Link>

      <section className="section">
        <h2 className="lista-titulo">Mis grupos</h2>
        <div className="lista-ajustes">
          {grupos.map(({ g, role }, i) => {
            const n = cuantos.get(g.id) ?? 1;
            const activo = g.id === group.id;
            return (
              <Fila
                key={g.id}
                href={activo ? '/perfil/grupo' : `/perfil/grupo?id=${g.id}`}
                icono="grupo"
                fondo={colores[i % 3]}
                titulo={g.name}
                sub={`${n} ${n === 1 ? 'integrante' : 'integrantes'}${role === 'admin' ? ' · admin' : ''}`}
                derecha={activo ? <span className="chip chip-pendiente">Activo</span> : null}
              />
            );
          })}
          <Fila href="/perfil/grupo/nuevo" icono="mas" titulo="Crear o sumarme a un grupo" />
        </div>
      </section>

      <section className="section">
        <h2 className="lista-titulo">App</h2>
        <div className="lista-ajustes">
          <Fila
            href="/perfil/bot"
            icono="bot"
            fondo="var(--lila)"
            titulo="Bot de Telegram"
            sub="@dondevamosbot"
            derecha={<span className={`chip ${status.linked ? 'chip-fuimos' : 'chip-instagram'}`}>{status.linked ? 'Conectado' : 'Sin conectar'}</span>}
          />
          <Fila href="/perfil/apariencia" icono="paleta" titulo="Apariencia" sub={null} derecha={<EstiloResumen />} />
          <VerGuiaDeNuevo />
          {esAdmin && (
            <Fila
              href="/perfil/reportes"
              icono="ayuda"
              fondo="var(--rosa)"
              titulo="Reportes de errores"
              sub="Solo lo ves vos"
              derecha={nuevos ? <span className="chip chip-pendiente">{nuevos} {nuevos === 1 ? 'nuevo' : 'nuevos'}</span> : null}
            />
          )}
        </div>
      </section>

      <div className="section perfil-salir">
        <SignOutButton />
      </div>
      <BottomNav active="perfil" />
    </main>
  );
}
