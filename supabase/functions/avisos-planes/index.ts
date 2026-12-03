// ¿Dónde vamos? — Avisos de planes por Telegram
// POST { tipo: 'nuevo', event_id }  → lo llama la app al armar un plan (con la sesión de quien lo armó):
//   avisa al resto del grupo que tenga el bot vinculado, con botones Voy / Quizás / No puedo.
// POST { tipo: 'recordatorios' }    → lo llama la tarea programada una vez por día (con la clave de la tarea):
//   recuerda los planes de mañana a quienes dijeron Voy o Quizás.
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { db, env } from '../_shared/lugares.ts';
import { type Plan, cargarPlan, esc, tecladoRsvp, textoPlan, ymdAR } from '../_shared/planes.ts';

const TOKEN = env('TELEGRAM_BOT_TOKEN');
const API = `https://api.telegram.org/bot${TOKEN}`;
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: CORS });

async function enviar(chat: number, html: string, reply_markup: unknown) {
  const res = await fetch(`${API}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chat, text: html, parse_mode: 'HTML', link_preview_options: { is_disabled: true }, reply_markup }),
  });
  const data = await res.json().catch(() => ({}));
  if (!data.ok) console.error('Telegram sendMessage', res.status, JSON.stringify(data));
  return data.ok === true;
}

/** Integrantes del grupo con el bot vinculado. */
async function conBot(groupId: string): Promise<{ id: string; chat: number }[]> {
  const { data: miembros } = await db.from('group_members').select('user_id').eq('group_id', groupId);
  const ids = (miembros ?? []).map((m: { user_id: string }) => m.user_id);
  if (!ids.length) return [];
  const { data } = await db.from('profiles').select('id, telegram_chat_id').in('id', ids).not('telegram_chat_id', 'is', null);
  return (data ?? []).map((p: { id: string; telegram_chat_id: number }) => ({ id: p.id, chat: p.telegram_chat_id }));
}

async function avisarNuevo(req: Request, eventId: string) {
  const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: u } = await db.auth.getUser(jwt);
  const user = u?.user;
  if (!user) return json({ error: 'sin sesión' }, 401);

  const plan = await cargarPlan(eventId);
  if (!plan) return json({ error: 'no existe' }, 404);
  const { data: miembro } = await db.from('group_members').select('user_id').eq('group_id', plan.group_id).eq('user_id', user.id).maybeSingle();
  if (!miembro) return json({ error: 'no sos del grupo' }, 403);

  // Se reserva el aviso: si dos pedidos llegan juntos, solo uno avisa.
  const { data: reservado } = await db
    .from('events')
    .update({ notified_at: new Date().toISOString() })
    .eq('id', eventId)
    .is('notified_at', null)
    .select('id')
    .maybeSingle();
  if (!reservado) return json({ ok: true, ya_avisado: true });

  const quien = (await db.from('profiles').select('display_name').eq('id', user.id).maybeSingle()).data?.display_name?.split(/\s+/)[0] ?? 'Alguien';
  const grupo = plan.groups?.name ? ` en <b>${esc(plan.groups.name)}</b>` : '';
  let enviados = 0;
  for (const p of await conBot(plan.group_id)) {
    if (p.id === user.id) continue;
    const mia = plan.event_attendees.find((a) => a.user_id === p.id)?.response ?? null;
    if (await enviar(p.chat, await textoPlan(plan, `📣 <b>${esc(quien)}</b> armó un plan${grupo}`, mia), tecladoRsvp(plan.id))) enviados++;
  }
  return json({ ok: true, enviados });
}

async function recordar() {
  const manana = ymdAR(new Date(Date.now() + 24 * 3600_000));
  const desde = `${manana}T00:00:00-03:00`;
  const hasta = `${manana}T23:59:59-03:00`;
  const { data: planes } = await db.from('events').select('id').gte('starts_at', desde).lte('starts_at', hasta).is('reminded_at', null);
  let enviados = 0;
  for (const { id } of planes ?? []) {
    const { data: reservado } = await db.from('events').update({ reminded_at: new Date().toISOString() }).eq('id', id).is('reminded_at', null).select('id').maybeSingle();
    if (!reservado) continue;
    const plan = (await cargarPlan(id)) as Plan | null;
    if (!plan) continue;
    const interesados = new Map(plan.event_attendees.filter((a) => a.response !== 'no').map((a) => [a.user_id, a.response]));
    for (const p of await conBot(plan.group_id)) {
      if (!interesados.has(p.id)) continue;
      if (await enviar(p.chat, await textoPlan(plan, '⏰ <b>¡Mañana tienen plan!</b>', interesados.get(p.id)), tecladoRsvp(plan.id))) enviados++;
    }
  }
  return json({ ok: true, planes: planes?.length ?? 0, enviados });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  if (!TOKEN) return json({ error: 'Falta TELEGRAM_BOT_TOKEN' }, 503);
  let body: { tipo?: string; event_id?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Bad request' }, 400);
  }
  try {
    if (body.tipo === 'nuevo' && typeof body.event_id === 'string') return await avisarNuevo(req, body.event_id);
    if (body.tipo === 'recordatorios') {
      const clave = req.headers.get('x-clave-tarea') ?? '';
      const { data: ok } = await db.rpc('clave_tarea_valida', { p_clave: clave });
      if (!ok) return json({ error: 'Forbidden' }, 403);
      return await recordar();
    }
    return json({ error: 'tipo desconocido' }, 400);
  } catch (e) {
    console.error('avisos-planes', e);
    return json({ error: 'falló' }, 500);
  }
});
