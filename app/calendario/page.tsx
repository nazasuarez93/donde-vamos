import Link from 'next/link';
import { getSession } from '@/lib/session';
import NotMember from '@/components/NotMember';
import Topbar from '@/components/Topbar';
import BottomNav from '@/components/BottomNav';
import Ilus from '@/components/Ilus';
import EventCard from '@/components/EventCard';
import { aIso, diaLargo, hoy, nombreMes, otroMes, semanas, ymd } from '@/lib/fechas';
import type { GroupEvent, Profile } from '@/lib/types';

export const dynamic = 'force-dynamic';

const SELECT = 'id, title, starts_at, ends_at, place_id, notes, created_by, created_at, places(id, name, category_id, city, address), event_attendees(user_id, response)';
const DIAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ mes?: string; dia?: string }> }) {
  const { supabase, user, isMember } = await getSession();
  if (!isMember) return <NotMember email={user.email} />;
  const sp = await searchParams;
  const hoyStr = hoy();
  const mes = /^\d{4}-\d{2}$/.test(sp.mes ?? '') ? sp.mes! : (sp.dia ?? hoyStr).slice(0, 7);
  const dia = /^\d{4}-\d{2}-\d{2}$/.test(sp.dia ?? '') && sp.dia!.startsWith(mes) ? sp.dia! : null;

  const [mesRes, perfilesRes] = await Promise.all([
    supabase
      .from('events')
      .select(SELECT)
      .gte('starts_at', aIso(`${mes}-01`, '00:00'))
      .lt('starts_at', aIso(`${otroMes(mes, 1)}-01`, '00:00'))
      .order('starts_at'),
    supabase.from('profiles').select('id, display_name'),
  ]);
  const delMes = (mesRes.data ?? []) as unknown as GroupEvent[];
  const nombres = new Map(((perfilesRes.data ?? []) as Pick<Profile, 'id' | 'display_name'>[]).map((p) => [p.id, p.display_name ?? '']));

  const porDia = new Map<string, GroupEvent[]>();
  for (const e of delMes) {
    const k = ymd(e.starts_at);
    porDia.set(k, [...(porDia.get(k) ?? []), e]);
  }
  const lista = dia ? porDia.get(dia) ?? [] : delMes;
  const nuevoHref = `/calendario/nuevo${dia ? `?dia=${dia}` : ''}`;

  return (
    <main className="app">
      <Topbar />
      <div className="row spread" style={{ alignItems: 'flex-end' }}>
        <div>
          <h1 style={{ fontSize: 28, margin: 0 }}>Calendario</h1>
          <p className="muted" style={{ margin: '2px 0 0' }}>Los planes del grupo, para que nadie se pierda una salida.</p>
        </div>
      </div>

      <section className="section card cal" aria-label={`Calendario de ${nombreMes(mes)}`}>
        <div className="cal-cabecera">
          <Link href={`/calendario?mes=${otroMes(mes, -1)}`} className="cal-flecha" aria-label="Mes anterior">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
          </Link>
          <h2 className="cal-mes">{nombreMes(mes)}</h2>
          <Link href={`/calendario?mes=${otroMes(mes, 1)}`} className="cal-flecha" aria-label="Mes siguiente">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6" /></svg>
          </Link>
        </div>
        <div className="cal-grilla" role="grid">
          {DIAS.map((d, i) => (
            <span key={i} className="cal-dsem" aria-hidden="true">{d}</span>
          ))}
          {semanas(mes).flat().map((d, i) =>
            d ? (
              <Link
                key={d}
                href={dia === d ? `/calendario?mes=${mes}` : `/calendario?mes=${mes}&dia=${d}`}
                className="cal-dia"
                data-hoy={d === hoyStr ? '' : undefined}
                data-elegido={d === dia ? '' : undefined}
                data-pasado={d < hoyStr ? '' : undefined}
                aria-label={`${diaLargo(d)}${porDia.get(d)?.length ? `, ${porDia.get(d)!.length} plan${porDia.get(d)!.length > 1 ? 'es' : ''}` : ''}`}
              >
                <span>{Number(d.slice(8))}</span>
                {porDia.get(d)?.length ? (
                  <span className="cal-puntos" aria-hidden="true">
                    {porDia.get(d)!.slice(0, 3).map((e) => (
                      <i key={e.id} data-evento={e.places?.category_id === 'evento' ? '' : undefined} />
                    ))}
                  </span>
                ) : null}
              </Link>
            ) : (
              <span key={`v${i}`} className="cal-dia cal-vacio" aria-hidden="true" />
            ),
          )}
        </div>
      </section>

      <section className="section">
        <div className="row spread">
          <h2 style={{ fontSize: 18, margin: 0 }}>{dia ? diaLargo(dia) : `Planes de ${nombreMes(mes).split(' ')[0].toLowerCase()}`}</h2>
          <Link href={nuevoHref} className="btn btn-primario btn-chico">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
            Armar plan
          </Link>
        </div>
        {lista.length === 0 ? (
          <div className="empty card">
            <Ilus name="saludo" alt="" accion="busca" dice={['¿qué día?', '¡armemos!']} />
            <p style={{ margin: 0, fontWeight: 600 }}>{dia ? 'No hay nada armado para este día.' : 'Todavía no hay planes este mes.'}</p>
            <Link href={nuevoHref} className="btn btn-chico">Armar el primero</Link>
          </div>
        ) : (
          <ul className="lista" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {lista.map((e) => (
              <li key={e.id}>
                <EventCard ev={e} meId={user.id} nombres={nombres} conDia={!dia} />
              </li>
            ))}
          </ul>
        )}
      </section>
      <BottomNav active="calendario" />
    </main>
  );
}
