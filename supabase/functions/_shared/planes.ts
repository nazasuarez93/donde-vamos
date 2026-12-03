// Planes del calendario: textos y botones que manda el bot de Telegram.
import { APP_URL, db } from './lugares.ts';

export type Resp = 'voy' | 'quizas' | 'no';
export const RESP_CODE: Record<string, Resp> = { v: 'voy', q: 'quizas', n: 'no' };
const RESP_TXT: Record<Resp, string> = { voy: 'Voy ✅', quizas: 'Quizás 🤔', no: 'No puedo 🙈' };

export type Plan = {
  id: string;
  group_id: string;
  title: string;
  starts_at: string;
  ends_at: string | null;
  notes: string | null;
  created_by: string | null;
  places: { id: string; name: string; address: string | null; city: string | null } | null;
  event_attendees: { user_id: string; response: Resp }[];
  groups: { name: string } | null;
};

const TZ = 'America/Argentina/Buenos_Aires';
export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const may = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
export const diaAR = (iso: string) => new Date(iso).toLocaleDateString('es-AR', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' });
export const horaAR = (iso: string) => new Date(iso).toLocaleTimeString('es-AR', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
/** 'YYYY-MM-DD' en Argentina. */
export const ymdAR = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);

export async function cargarPlan(id: string): Promise<Plan | null> {
  const { data } = await db
    .from('events')
    .select('id, group_id, title, starts_at, ends_at, notes, created_by, places(id, name, address, city), event_attendees(user_id, response), groups(name)')
    .eq('id', id)
    .maybeSingle();
  return (data as unknown as Plan) ?? null;
}

export async function nombres(ids: string[]): Promise<Map<string, string>> {
  if (!ids.length) return new Map();
  const { data } = await db.from('profiles').select('id, display_name').in('id', ids);
  return new Map((data ?? []).map((p: { id: string; display_name: string | null }) => [p.id, (p.display_name ?? 'Alguien').split(/\s+/)[0]]));
}

/** Mensaje del plan. encabezado: la primera línea (aviso nuevo, recordatorio, etc.). */
export async function textoPlan(p: Plan, encabezado: string, mia?: Resp | null) {
  const ids = [...new Set([...(p.event_attendees ?? []).map((a) => a.user_id), ...(p.created_by ? [p.created_by] : [])])];
  const n = await nombres(ids);
  const lista = (r: Resp) => (p.event_attendees ?? []).filter((a) => a.response === r).map((a) => esc(n.get(a.user_id) ?? 'Alguien'));
  const van = lista('voy');
  const quizas = lista('quizas');
  const horario = `${horaAR(p.starts_at)}${p.ends_at ? ` a ${horaAR(p.ends_at)}` : ''} h`;
  const lugar = p.places
    ? `\n📍 <b>${esc(p.places.name)}</b>${[p.places.address, p.places.city].filter(Boolean).length ? ` · ${esc([p.places.address, p.places.city].filter(Boolean).join(', '))}` : ''}`
    : '';
  return (
    `${encabezado}\n\n` +
    `<b>${esc(p.title)}</b>\n` +
    `🗓 ${may(diaAR(p.starts_at))}, ${horario}` +
    lugar +
    (p.notes ? `\n📝 ${esc(p.notes)}` : '') +
    `\n\n👥 Van: ${van.length ? van.join(', ') : 'nadie todavía'}` +
    (quizas.length ? `\n🤔 Quizás: ${quizas.join(', ')}` : '') +
    (mia ? `\n\nTu respuesta: <b>${RESP_TXT[mia]}</b>` : '\n\n¿Vas?')
  );
}

export const tecladoRsvp = (id: string) => ({
  inline_keyboard: [
    [
      { text: '✅ Voy', callback_data: `rsvp:${id}:v` },
      { text: '🤔 Quizás', callback_data: `rsvp:${id}:q` },
      { text: '🙈 No puedo', callback_data: `rsvp:${id}:n` },
    ],
    [{ text: 'Ver en la app', url: `${APP_URL}/calendario/${id}` }],
  ],
});
