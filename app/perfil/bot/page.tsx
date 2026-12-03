import Link from 'next/link';
import { getSession } from '@/lib/session';
import Topbar from '@/components/Topbar';
import BottomNav from '@/components/BottomNav';
import Icono from '@/components/Icono';
import Fila from '@/components/Fila';
import { BOT_URL, type BotStatus } from '@/lib/bot';

export const dynamic = 'force-dynamic';

export default async function BotPage() {
  const { supabase } = await getSession();
  const [{ data: bot }, { data: phone }] = await Promise.all([supabase.rpc('my_bot_status'), supabase.rpc('my_phone')]);
  const s = (bot as BotStatus | null) ?? { has_phone: false, linked: false };
  return (
    <main className="app">
      <Topbar backHref="/perfil" backLabel="Perfil" />
      <div className="row spread" style={{ flexWrap: 'nowrap' }}>
        <h1 className="pantalla-titulo">Bot de Telegram</h1>
        <span className={`chip ${s.linked ? 'chip-fuimos' : 'chip-instagram'}`}>{s.linked ? 'Conectado' : 'Sin conectar'}</span>
      </div>
      <p className="muted" style={{ margin: '4px 0 14px' }}>
        Mandale un link de Google Maps o Instagram, o el nombre y la ciudad de un lugar, y lo guarda en tu grupo. También te avisa de los planes.
      </p>
      <div className="card bot-tarjeta">
        <span className="fila-ico" style={{ background: 'var(--lila)', width: 48, height: 48, borderRadius: 16 }}><Icono name="bot" size={24} /></span>
        <span className="fila-txt">
          <b>@dondevamosbot</b>
          <small>
            {s.linked
              ? `Vinculado a ${phone ? `+${String(phone).replace(/^\+/, '')}` : 'tu celular'}`
              : s.has_phone
                ? 'Abrilo, tocá Iniciar y después Compartir mi número'
                : 'Primero cargá tu celular en Mis datos'}
          </small>
        </span>
      </div>
      {!s.has_phone && (
        <Link href="/perfil/datos" className="btn btn-suave btn-bloque" style={{ marginTop: 10 }}>Cargar mi celular</Link>
      )}
      <a className="btn btn-primario btn-bloque" style={{ marginTop: 10 }} href={BOT_URL} target="_blank" rel="noreferrer">Abrir el bot en Telegram</a>

      <section className="section">
        <h2 className="lista-titulo">Comandos</h2>
        <div className="card comandos">
          <p><code>/grupo</code> Elegir en qué grupo guarda</p>
          <p><code>/app</code> Cómo instalar la app</p>
          <p><code>/ayuda</code> Qué le podés mandar</p>
        </div>
      </section>
      <section className="section">
        <div className="lista-ajustes">
          <Fila href="/como-usar" icono="ayuda" titulo="Guía con video" sub="Cómo usarlo paso a paso" />
        </div>
      </section>
      <BottomNav active="perfil" />
    </main>
  );
}
