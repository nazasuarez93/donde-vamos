import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSession } from '@/lib/session';
import NotMember from '@/components/NotMember';
import Topbar from '@/components/Topbar';
import BottomNav from '@/components/BottomNav';
import Ilus from '@/components/Ilus';
import Icono from '@/components/Icono';
import { BorrarPlan, CompartirPlan, Rsvp } from '@/components/EventActions';
import { diaLargo, hhmm, hoy, ymd } from '@/lib/fechas';
import { RSVP_LABEL, type GroupEvent, type RsvpResponse } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, user, isMember } = await getSession();
  if (!isMember) return <NotMember email={user.email} />;
  const { id } = await params;
  const [evRes, perfilesRes] = await Promise.all([
    supabase
      .from('events')
      .select('id, title, starts_at, ends_at, place_id, notes, created_by, created_at, places(id, name, category_id, city, address), event_attendees(user_id, response)')
      .eq('id', id)
      .maybeSingle(),
    supabase.from('profiles').select('id, display_name'),
  ]);
  const ev = evRes.data as unknown as GroupEvent | null;
  if (!ev) notFound();
  const nombres = new Map(((perfilesRes.data ?? []) as { id: string; display_name: string | null }[]).map((p) => [p.id, p.display_name || 'Alguien']));
  const nombre = (uid: string) => (uid === user.id ? 'Vos' : nombres.get(uid) ?? 'Alguien');
  const dia = ymd(ev.starts_at);
  const pasado = dia < hoy();
  const resp = ev.event_attendees ?? [];
  const mia = (resp.find((a) => a.user_id === user.id)?.response ?? null) as RsvpResponse | null;
  const grupos: RsvpResponse[] = ['voy', 'quizas', 'no'];
  const esEvento = ev.places?.category_id === 'evento';
  const horario = `${hhmm(ev.starts_at)}${ev.ends_at ? ` a ${hhmm(ev.ends_at)}` : ''} h`;
  const textoCompartir = `${ev.title} — ${diaLargo(dia)}, ${horario}${ev.places ? ` en ${ev.places.name}` : ''}. ¿Vas?`;

  return (
    <main className="app">
      <Topbar backHref={`/calendario?mes=${dia.slice(0, 7)}&dia=${dia}`} backLabel="Calendario" />

      <div className="hero-photo plan-hero" data-evento={esEvento ? '' : undefined}>
        <Ilus
          name="pareja"
          alt=""
          style={{ width: 120 }}
          accion={pasado ? 'saluda' : esEvento ? 'baila' : 'marca'}
          dice={pasado ? ['¡qué buena!', '¿otra?'] : esEvento ? ['♪', '¡vamos!'] : ['¡ese día!', '¿vas?']}
        />
        <span className="plan-hero-fecha">
          <Icono name="calendario" size={16} />
          {diaLargo(dia)}
        </span>
      </div>

      <section className="section">
        {pasado && <span className="chip">Ya pasó</span>}
        <h1 style={{ fontSize: 30, lineHeight: 1.1 }}>{ev.title}</h1>
        <p className="muted plan-dato">
          <Icono name="reloj" size={16} />
          {horario}
        </p>
        {ev.places ? (
          <Link href={`/lugares/${ev.places.id}`} className="card plan-lugar">
            <Icono name="pin" size={20} />
            <span className="place-info">
              <strong>{ev.places.name}</strong>
              <span className="muted">{[ev.places.address, ev.places.city].filter(Boolean).join(' · ') || 'Ver el lugar'}</span>
            </span>
          </Link>
        ) : (
          <p className="muted" style={{ margin: 0 }}>Sin lugar elegido todavía.</p>
        )}
        {ev.notes && <p className="plan-nota">{ev.notes}</p>}
        {ev.created_by && <p className="muted" style={{ margin: 0 }}>Armado por {nombre(ev.created_by)}</p>}
      </section>

      {!pasado && (
        <section className="section card" style={{ padding: 16 }}>
          <h2 style={{ fontSize: 18 }}>¿Vas?</h2>
          <Rsvp eventId={ev.id} actual={mia} />
        </section>
      )}

      <section className="section">
        <h2 style={{ fontSize: 18 }}>Quiénes van</h2>
        {resp.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>Nadie respondió todavía.</p>
        ) : (
          grupos.map((g) => {
            const gente = resp.filter((a) => a.response === g);
            if (!gente.length) return null;
            return (
              <div key={g} className="plan-grupo">
                <span className={`chip chip-rsvp chip-${g}`}>{RSVP_LABEL[g]} · {gente.length}</span>
                <span className="plan-gente">{gente.map((a) => nombre(a.user_id)).join(', ')}</span>
              </div>
            );
          })
        )}
      </section>

      <div className="row" style={{ marginTop: 20 }}>
        <CompartirPlan texto={textoCompartir} />
        <Link href={`/calendario/${ev.id}/editar`} className="btn btn-suave btn-chico">Editar</Link>
        <BorrarPlan eventId={ev.id} />
      </div>
      <BottomNav active="calendario" />
    </main>
  );
}
