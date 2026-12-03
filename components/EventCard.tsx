import Link from 'next/link';
import { diaCorto, hhmm, hoy, mesCorto, semCorto, ymd } from '@/lib/fechas';
import type { GroupEvent } from '@/lib/types';
import Icono from './Icono';

/** Tarjeta de un plan del calendario: fecha, lugar, quiénes van y tu respuesta. */
export default function EventCard({ ev, meId, nombres, conDia = true }: { ev: GroupEvent; meId: string; nombres: Map<string, string>; conDia?: boolean }) {
  const dia = ymd(ev.starts_at);
  const van = (ev.event_attendees ?? []).filter((a) => a.response === 'voy');
  const mia = ev.event_attendees?.find((a) => a.user_id === meId)?.response;
  const pasado = dia < hoy();
  const esEvento = ev.places?.category_id === 'evento';
  const iniciales = (id: string) => (nombres.get(id) || '?').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <Link href={`/calendario/${ev.id}`} className="card evento-card" data-pasado={pasado ? '' : undefined}>
      <span className="evento-fecha" data-evento={esEvento ? '' : undefined}>
        <span className="evento-dmes">{semCorto(dia)}</span>
        <span className="evento-dnum">{Number(dia.slice(8))}</span>
        <span className="evento-dmes">{mesCorto(dia)}</span>
      </span>
      <span className="evento-info">
        <span className="evento-titulo">{ev.title}</span>
        <span className="muted evento-meta">
          <Icono name="reloj" size={14} />
          {hhmm(ev.starts_at)}
          {conDia ? ` · ${diaCorto(dia)}` : ''}
          {ev.places ? (
            <>
              {' · '}
              <Icono name="pin" size={14} />
              {ev.places.name}
            </>
          ) : null}
        </span>
        <span className="evento-pie">
          <span className="avatares" aria-label={`${van.length} ${van.length === 1 ? 'va' : 'van'}`}>
            {van.slice(0, 4).map((a) => (
              <i key={a.user_id}>{iniciales(a.user_id)}</i>
            ))}
            {van.length > 4 && <i className="mas">+{van.length - 4}</i>}
          </span>
          <span className="muted">{van.length ? `${van.length} ${van.length === 1 ? 'va' : 'van'}` : 'Nadie confirmó todavía'}</span>
          {mia && <span className={`chip chip-rsvp chip-${mia}`}>{mia === 'voy' ? 'Vas' : mia === 'quizas' ? 'Quizás' : 'No vas'}</span>}
        </span>
      </span>
    </Link>
  );
}
