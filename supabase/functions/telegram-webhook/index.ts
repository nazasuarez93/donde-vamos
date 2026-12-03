// ¿Dónde vamos? — Bot de Telegram
// Recibe links de Google Maps, publicaciones o perfiles de Instagram, lugares de Telegram o nombre + ciudad,
// identifica el lugar, pregunta la categoría con botones y lo guarda en el grupo activo de la persona.
// Pensado "a prueba de errores": si la búsqueda es dudosa ofrece opciones, todo se puede corregir o deshacer,
// y cualquier mensaje que no entienda recibe una respuesta que explica qué hacer.
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import {
  APP_URL,
  CATEGORIES,
  type Candidate,
  type Category,
  type Pending,
  db,
  env,
  identify,
  norm,
  placeDetails,
  savePlace,
} from '../_shared/lugares.ts';
import { RESP_CODE, cargarPlan, tecladoRsvp, textoPlan } from '../_shared/planes.ts';

const TOKEN = env('TELEGRAM_BOT_TOKEN');
const API = `https://api.telegram.org/bot${TOKEN}`;
const SELF_URL = `${env('SUPABASE_URL')}/functions/v1/telegram-webhook`;
const DAILY_LIMIT = 40;
const UNDO_MINUTES = 15;

/** Secreto del webhook derivado del token: Telegram lo manda en cada pedido. */
async function webhookSecret() {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`donde-vamos:${TOKEN}`));
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 48);
}

async function tg(method: string, payload: Record<string, unknown>) {
  const res = await fetch(`${API}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!data.ok) console.error('Telegram', method, res.status, JSON.stringify(data));
  return data;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const say = (chat: number, html: string, extra: Record<string, unknown> = {}) =>
  tg('sendMessage', { chat_id: chat, text: html, parse_mode: 'HTML', link_preview_options: { is_disabled: true }, ...extra });
const clearButtons = (chat: number, messageId: number) =>
  tg('editMessageReplyMarkup', { chat_id: chat, message_id: messageId, reply_markup: { inline_keyboard: [] } });

const APP_HOST = APP_URL.replace('https://', '');
const HOWTO = `${APP_URL}/como-usar`;

const HELP =
  'Mandame:\n• Un link de <b>Google Maps</b> (Compartir → Telegram)\n• El <b>perfil</b> o una publicación de <b>Instagram</b>\n• O el <b>nombre y la ciudad</b> de un lugar, ej: <i>Manolo Mar del Plata</i>\n\n' +
  'Podés sumar la categoría y etiquetas en el mismo mensaje, ej: <i>cena #cita</i>.\n' +
  `<a href="${HOWTO}">Ver la guía completa</a>`;

const INSTALL =
  '📲 <b>Cómo tener la app en tu iPhone</b>\n\n' +
  `1. Abrí <a href="${APP_URL}">${APP_HOST}</a> en <b>Safari</b> e ingresá con tu mail y contraseña.\n` +
  '2. Tocá el botón <b>Compartir</b> (el cuadrado con la flechita para arriba; si no lo ves, tocá los tres puntitos <b>⋯</b>).\n' +
  '3. Elegí <b>Agregar a pantalla de inicio</b> y después <b>Agregar</b>.\n\n' +
  'Te queda el ícono de la patita en tu iPhone y se abre como una app más. 🐾';

const SIGN_UP =
  'Para usar el bot primero necesitás tu cuenta en la app:\n\n' +
  `1. Entrá a <a href="${APP_URL}/login?modo=crear">${APP_HOST}</a> y tocá <b>Crear cuenta</b> con tu mail y una contraseña.\n` +
  '2. Confirmá el mail que te llega.\n' +
  '3. Creá tu grupo, o abrí el link de invitación que te pasaron para sumarte a uno.\n' +
  '4. En <b>Perfil</b>, cargá tu número de celular.\n' +
  '5. Volvé acá y tocá <b>Compartir mi número</b>.';

const CONTACT_KEYBOARD = {
  keyboard: [[{ text: '📱 Compartir mi número', request_contact: true }]],
  one_time_keyboard: true,
  resize_keyboard: true,
};

/** Bienvenida al vincularse. Ale tiene un mensaje especial. */
async function welcome(profileId: string) {
  const { data } = await db.auth.admin.getUserById(profileId);
  const email = data?.user?.email?.toLowerCase() ?? '';
  if (email === 'alecarballeyra@gmail.com') {
    return (
      '¡Hola Ale! 🐾 Bienvenido a <b>¿Dónde vamos?</b>\n\n' +
      'Naza armó esto para que guarden juntos todos los lugares a los que tienen ganas de ir. ' +
      'Cada vez que veas algo que te tiente, mandámelo y lo guardo en la app. ' +
      'Después pueden puntuarlo, anotar qué comieron y, cuando no sepan a dónde ir, tocar <b>Sorprendeme</b>. 💜\n\n' +
      HELP
    );
  }
  return `¡Listo, ya te reconozco! 🎉\n\n${HELP}`;
}

// ---------- Interpretar respuestas escritas ----------
const CATEGORY_WORDS: Record<Category, string[]> = {
  desayuno: ['desayuno', 'desayunar', 'brunch', 'manana'],
  almuerzo: ['almuerzo', 'almorzar', 'mediodia', 'lunch'],
  merienda: ['merienda', 'merendar', 'tarde', 'cafecito'],
  cena: ['cena', 'cenar', 'noche'],
  evento: ['evento', 'show', 'recital', 'concierto', 'fiesta', 'feria', 'festival', 'obra', 'teatro', 'expo'],
};

/** Categoría a partir de una respuesta corta (acepta sinónimos, tildes y número 1-5). */
function categoryReply(text: string): Category | null {
  const t = norm(text);
  const cats = Object.keys(CATEGORIES) as Category[];
  const n = Number(t);
  if (Number.isInteger(n) && n >= 1 && n <= cats.length) return cats[n - 1];
  // Respuestas cortas aceptan sinónimos; en textos largos solo el nombre exacto (para no confundir nombres de lugares)
  const words = t.split(' ').length <= 3 ? (c: Category) => CATEGORY_WORDS[c] : (c: Category) => [c];
  for (const c of cats) if (words(c).some((w) => new RegExp(`\\b${w}\\b`).test(t))) return c;
  return null;
}

const isCancel = (t: string) => /^(cancel(a|ar)?|no|nada|dejalo|deja|olvidalo|basta|stop|chau)\b/.test(norm(t));
const isSmallTalk = (t: string) =>
  t.length < 25 &&
  (/^(gracias|grax|genial|dale|ok|okey|oki|listo|joya|perfecto|buenisimo|barbaro|ja(ja)+|je(je)+|si+|bien|buenas noches|chau)\b/.test(norm(t)) ||
    /^[\p{Extended_Pictographic}\s]+$/u.test(t));
const looksLikePhone = (t: string) => /^\+?[\d\s().-]{8,}$/.test(t.trim());

// ---------- Botones ----------
function categoryKeyboard(rowId: string) {
  const cats = Object.keys(CATEGORIES) as Category[];
  const btn = (c: Category) => ({ text: CATEGORIES[c], callback_data: `cat:${c}:${rowId}` });
  return {
    inline_keyboard: [cats.slice(0, 3).map(btn), cats.slice(3).map(btn), [{ text: '🙅 No es este lugar', callback_data: `no:${rowId}` }]],
  };
}

function candidatesKeyboard(rowId: string, cands: Candidate[]) {
  return {
    inline_keyboard: [
      ...cands.map((c, i) => [{ text: `${i + 1}. ${c.name}`.slice(0, 60), callback_data: `pick:${i}:${rowId}` }]),
      [{ text: '🙅 Ninguno de estos', callback_data: `pick:x:${rowId}` }],
    ],
  };
}

function placeLine(d: { name: string; address?: string | null; city?: string | null }) {
  const where = [d.address, d.city].filter(Boolean).join(', ');
  return `<b>${esc(d.name)}</b>${where ? `\n📍 ${esc(where)}` : ''}`;
}

function confirmSaved(chat: number, name: string, category: Category, id: string, duplicate: boolean, where: string, canUndo: boolean) {
  const link = `${APP_URL}/lugares/${id}`;
  if (duplicate) return say(chat, `<b>${esc(name)}</b> ya estaba guardado. <a href="${link}">Ver en la app</a>`);
  return say(
    chat,
    `¡Listo! Guardé <b>${esc(name)}</b> en <b>${CATEGORIES[category]}</b>${where}. 🐾\n<a href="${link}">Ver en la app</a>`,
    canUndo ? { reply_markup: { inline_keyboard: [[{ text: '↩️ Deshacer', callback_data: `undo:${id}` }]] } } : {},
  );
}

type BotProfile = { group_id: string | null; group_name: string | null; groups: { id: string; name: string }[]; today: number };

async function botProfile(profileId: string): Promise<BotProfile> {
  const { data } = await db.rpc('bot_profile', { p_profile: profileId });
  return (data ?? { group_id: null, group_name: null, groups: [], today: 0 }) as BotProfile;
}

function askGroup(chat: number, bp: BotProfile, intro: string) {
  return say(chat, intro, {
    reply_markup: {
      inline_keyboard: bp.groups.map((g) => [{ text: (g.id === bp.group_id ? '✓ ' : '') + g.name, callback_data: `grp:${g.id}` }]),
    },
  });
}

const NO_GROUP = `Todavía no estás en ningún grupo. Creá uno en <a href="${APP_URL}/bienvenida">la app</a> o abrí el link de invitación que te pasaron.`;

type Row = { id: string; status: string; pending: Record<string, unknown> | null; group_id: string | null; profile_id: string | null };

async function getRow(id: string, profileId: string): Promise<Row | null> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const { data } = await db.from('bot_messages').select('id, status, pending, group_id, profile_id').eq('id', id).maybeSingle();
  return data && data.profile_id === profileId ? (data as Row) : null;
}

/** Última conversación abierta (para respuestas escritas). */
async function openConversation(key: string): Promise<Row | null> {
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { data } = await db
    .from('bot_messages')
    .select('id, status, pending, group_id, profile_id')
    .eq('phone', key)
    .in('status', ['esperando_categoria', 'esperando_nombre', 'esperando_eleccion'])
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as Row) ?? null;
}

// deno-lint-ignore no-explicit-any
async function handle(update: any) {
  let groupId: string | null = null;
  const msg = update.message ?? update.callback_query?.message;
  const chat: number | undefined = msg?.chat?.id;
  if (!chat) return;
  if (msg.chat.type !== 'private') {
    const t: string = update.message?.text ?? '';
    if (/^\/start|@dondevamosbot/i.test(t)) await say(chat, 'Funciono solo por chat privado: escribime directo a @dondevamosbot 🐾');
    return;
  }
  const key = `tg:${chat}`;
  const updateKey = `tg:${update.update_id}`;

  const { data: dup } = await db.from('bot_messages').select('id').eq('wa_message_id', updateKey).maybeSingle();
  if (dup) return; // reintento de Telegram

  /** Registra el mensaje y devuelve su id (sirve para atar los botones a esta conversación). */
  const log = async (row: Record<string, unknown>, profileId: string | null, body: string): Promise<string | null> => {
    const { data } = await db
      .from('bot_messages')
      .insert({ wa_message_id: updateKey, phone: key, channel: 'telegram', profile_id: profileId, group_id: groupId, body: body.slice(0, 2000), ...row })
      .select('id')
      .single();
    return data?.id ?? null;
  };

  // ---------- Vincular: comparte su contacto (tiene que ser el propio) ----------
  const contact = update.message?.contact;
  if (contact) {
    if (contact.user_id !== update.message.from?.id) {
      await say(chat, 'Ese es el contacto de otra persona. Tocá el botón de abajo para compartir <b>tu</b> número.', { reply_markup: CONTACT_KEYBOARD });
      return;
    }
    const { data: linked } = await db.rpc('link_telegram', { p_phone: contact.phone_number, p_chat_id: chat });
    await log({ status: linked ? 'procesado' : 'no_identificado' }, linked ?? null, 'contacto');
    if (!linked) {
      await say(chat, `No encontré tu número en ¿Dónde vamos?.\n\n${SIGN_UP}`, { reply_markup: CONTACT_KEYBOARD });
      return;
    }
    await say(chat, await welcome(linked), { reply_markup: { remove_keyboard: true } });
    await say(chat, INSTALL);
    return;
  }

  const { data: profileId } = await db.rpc('profile_by_telegram', { p_chat_id: chat });
  if (!profileId) {
    const typedText: string = update.message?.text ?? '';
    await log({ status: 'no_identificado' }, null, typedText);
    if (update.callback_query) await tg('answerCallbackQuery', { callback_query_id: update.callback_query.id });
    if (looksLikePhone(typedText)) {
      await say(chat, 'No hace falta escribir el número: tocá el botón <b>📱 Compartir mi número</b> de abajo.', { reply_markup: CONTACT_KEYBOARD });
    } else {
      await say(
        chat,
        '¡Hola! Soy el bot de <b>¿Dónde vamos?</b> 🐾\nPara saber quién sos, tocá el botón de abajo y compartí tu número. Tiene que ser el mismo que cargaste en tu perfil de la app.\n\n' +
          `¿Todavía no tenés cuenta? <a href="${APP_URL}/login?modo=crear">Creala acá</a>.`,
        { reply_markup: CONTACT_KEYBOARD },
      );
    }
    return;
  }

  const bp = await botProfile(profileId);
  groupId = bp.group_id;
  const many = bp.groups.length > 1;
  const inGroup = many && bp.group_name ? ` (grupo <b>${esc(bp.group_name)}</b>)` : '';

  // ---------- Botones ----------
  if (update.callback_query) {
    const cq = update.callback_query;
    const data: string = cq.data ?? '';
    const ack = (text?: string) => tg('answerCallbackQuery', { callback_query_id: cq.id, ...(text ? { text } : {}) });
    const [kind, a, b] = data.split(':');

    // Respuesta a un plan del calendario: Voy / Quizás / No puedo
    if (kind === 'rsvp') {
      const resp = RESP_CODE[b];
      const plan = resp ? await cargarPlan(a) : null;
      const { data: miembro } = plan
        ? await db.from('group_members').select('user_id').eq('group_id', plan.group_id).eq('user_id', profileId).maybeSingle()
        : { data: null };
      if (!plan || !miembro) {
        await ack('Ese plan ya no está disponible');
        await clearButtons(chat, msg.message_id);
        return;
      }
      const { error } = await db
        .from('event_attendees')
        .upsert({ event_id: plan.id, user_id: profileId, response: resp, updated_at: new Date().toISOString() }, { onConflict: 'event_id,user_id' });
      if (error) {
        await ack('No pude guardar tu respuesta, probá de nuevo');
        return;
      }
      await ack(resp === 'voy' ? '¡Anotado! Nos vemos ahí' : resp === 'quizas' ? 'Anotado como quizás' : 'Anotado, la próxima será');
      const actualizado = await cargarPlan(plan.id);
      const original: string = msg.text ?? '';
      const encabezado = original.split('\n')[0] || '🗓 Plan';
      await tg('editMessageText', {
        chat_id: chat,
        message_id: msg.message_id,
        text: await textoPlan(actualizado ?? plan, esc(encabezado), resp),
        parse_mode: 'HTML',
        link_preview_options: { is_disabled: true },
        reply_markup: tecladoRsvp(plan.id),
      });
      return;
    }

    if (kind === 'grp') {
      const ok = (await db.rpc('bot_set_group', { p_profile: profileId, p_group: a })).data;
      const name = bp.groups.find((g) => g.id === a)?.name ?? '';
      await ack();
      await clearButtons(chat, msg.message_id);
      await say(chat, ok ? `Listo, ahora guardo en <b>${esc(name)}</b>.` : 'No pude cambiar de grupo.');
      return;
    }

    if (kind === 'undo') {
      const since = new Date(Date.now() - UNDO_MINUTES * 60 * 1000).toISOString();
      const { data: deleted } = await db
        .from('places')
        .delete()
        .eq('id', a)
        .eq('added_by', profileId)
        .gte('created_at', since)
        .select('name');
      await ack();
      await clearButtons(chat, msg.message_id);
      await say(
        chat,
        deleted?.length
          ? `Listo, borré <b>${esc(deleted[0].name)}</b>. Mandame el lugar correcto cuando quieras.`
          : `Ya no lo puedo deshacer desde acá (pasaron más de ${UNDO_MINUTES} minutos). Borralo desde la app.`,
      );
      return;
    }

    const row = await getRow(kind === 'pick' ? b : kind === 'cat' ? b : a, profileId);
    if (!row) {
      await ack('Esa pregunta ya venció');
      await clearButtons(chat, msg.message_id);
      await say(chat, 'Esa pregunta ya venció. Mandame el lugar de nuevo.');
      return;
    }
    groupId = row.group_id ?? groupId;

    if (kind === 'no') {
      await db.from('bot_messages').update({ status: 'cancelado' }).eq('id', row.id);
      await ack();
      await clearButtons(chat, msg.message_id);
      await say(chat, 'Perdón 🙈 ¿Me mandás el nombre y la ciudad más exactos? Ej: <i>Manolo Rivadavia Mar del Plata</i>. También podés mandarme el link de Google Maps.');
      return;
    }

    if (kind === 'pick') {
      if (row.status !== 'esperando_eleccion') {
        await ack('Ya elegiste');
        return;
      }
      await clearButtons(chat, msg.message_id);
      if (a === 'x') {
        await db.from('bot_messages').update({ status: 'cancelado' }).eq('id', row.id);
        await ack();
        await say(chat, 'Ok. Probá con el nombre y la ciudad más exactos, o mandame el link de Google Maps del lugar.');
        return;
      }
      const p = row.pending as { candidates: Candidate[]; source: Pending['source']; source_url: string | null; tags: string[]; category: Category | null };
      const cand = p.candidates?.[Number(a)];
      await ack();
      const details = cand ? await placeDetails(cand.id) : null;
      if (!details) {
        await say(chat, 'No pude traer los datos de ese lugar. Probá de nuevo en un rato.');
        return;
      }
      const pending: Pending = { details, source: p.source, source_url: p.source_url, tags: p.tags ?? [] };
      if (p.category) {
        const { place, duplicate } = await savePlace(profileId, groupId!, pending, p.category);
        await db.from('bot_messages').update({ status: duplicate ? 'duplicado' : 'procesado', place_id: place.id, category_id: p.category }).eq('id', row.id);
        await confirmSaved(chat, place.name, p.category, place.id, duplicate, inGroup, !duplicate);
        return;
      }
      const { data: existing } = await db.from('places').select('id, name').eq('group_id', groupId).eq('google_place_id', details.google_place_id).maybeSingle();
      if (existing) {
        await db.from('bot_messages').update({ status: 'duplicado', place_id: existing.id }).eq('id', row.id);
        await say(chat, `<b>${esc(existing.name)}</b> ya estaba guardado. <a href="${APP_URL}/lugares/${existing.id}">Ver en la app</a>`);
        return;
      }
      await db.from('bot_messages').update({ status: 'esperando_categoria', pending }).eq('id', row.id);
      await say(chat, `${placeLine(details)}\n\n¿En qué categoría lo guardo?`, { reply_markup: categoryKeyboard(row.id) });
      return;
    }

    if (kind === 'cat') {
      if (row.status !== 'esperando_categoria' || !row.pending) {
        await ack('Ya está guardado');
        await clearButtons(chat, msg.message_id);
        return;
      }
      const chosen = a as Category;
      if (!(chosen in CATEGORIES)) {
        await ack();
        return;
      }
      await ack(`Guardando en ${CATEGORIES[chosen]}…`);
      await clearButtons(chat, msg.message_id);
      const { place, duplicate } = await savePlace(profileId, groupId!, row.pending as Pending, chosen);
      await db.from('bot_messages').update({ status: duplicate ? 'duplicado' : 'procesado', place_id: place.id, category_id: chosen }).eq('id', row.id);
      await confirmSaved(chat, place.name, chosen, place.id, duplicate, inGroup, !duplicate);
      return;
    }

    await ack();
    return;
  }

  // ---------- Mensajes ----------
  const m = update.message ?? {};
  let text: string = (m.text ?? m.caption ?? '').trim();
  let bias: { lat: number; lng: number } | undefined;

  // Lugar compartido desde el mapa de Telegram
  if (m.venue) {
    text = `${m.venue.title} ${m.venue.address ?? ''}`.trim();
    bias = { lat: m.venue.location.latitude, lng: m.venue.location.longitude };
  } else if (m.location) {
    await log({ status: 'recibido' }, profileId, 'ubicación');
    await say(chat, 'Recibí una ubicación 📍 pero necesito saber qué lugar es. Mandame el nombre (y la ciudad), o el link de Google Maps.');
    return;
  } else if (!text && (m.photo || m.sticker || m.voice || m.audio || m.video || m.video_note || m.document || m.animation)) {
    await log({ status: 'recibido' }, profileId, 'adjunto');
    await say(
      chat,
      m.voice || m.audio
        ? 'Todavía no entiendo audios 🙉 Escribime el nombre y la ciudad del lugar, o mandame el link de Maps o Instagram.'
        : 'Lindo 😄 pero solo entiendo links y nombres. Mandame el link de Google Maps o Instagram, o el nombre y la ciudad del lugar.',
    );
    return;
  }

  if (/^\/grupo\b/i.test(text)) {
    await log({ status: 'recibido' }, profileId, text);
    if (!bp.groups.length) await say(chat, NO_GROUP);
    else if (!many) await say(chat, `Guardo todo en <b>${esc(bp.group_name ?? bp.groups[0].name)}</b>. Si te sumás a otro grupo, acá vas a poder elegir.`);
    else await askGroup(chat, bp, '¿En qué grupo guardo los lugares?');
    return;
  }
  if (/^\/app\b/i.test(text)) {
    await log({ status: 'recibido' }, profileId, text);
    await say(chat, INSTALL);
    return;
  }
  if (!text || /^\/(start|ayuda|help)\b/i.test(text) || /^(hola|holis|buenas|buen dia|ayuda|help|como funciona|que hago)\b/.test(norm(text)) || text.trim() === '?') {
    await log({ status: 'recibido' }, profileId, text);
    await say(chat, `¡Hola! 🐾 ${HELP}`);
    return;
  }
  if (text.startsWith('/')) {
    await log({ status: 'recibido' }, profileId, text);
    await say(chat, `No conozco ese comando. Los que tengo son /ayuda, /grupo y /app.\n\n${HELP}`);
    return;
  }
  if (!groupId) {
    await log({ status: 'no_identificado' }, profileId, text);
    if (bp.groups.length) await askGroup(chat, bp, 'Antes de guardar, elegí en qué grupo:');
    else await say(chat, NO_GROUP);
    return;
  }

  const hasUrl = /https?:\/\//.test(text);
  const open = await openConversation(key);

  // Respuestas escritas a una pregunta abierta
  if (open && !hasUrl) {
    if (isCancel(text)) {
      await db.from('bot_messages').update({ status: 'cancelado' }).eq('id', open.id);
      await log({ status: 'recibido' }, profileId, text);
      await say(chat, 'Listo, lo dejo. Cuando quieras mandame otro lugar 🐾');
      return;
    }
    if (open.status === 'esperando_categoria' && open.pending) {
      const chosen = categoryReply(text);
      if (chosen) {
        groupId = open.group_id ?? groupId;
        const { place, duplicate } = await savePlace(profileId, groupId!, open.pending as Pending, chosen);
        await db.from('bot_messages').update({ status: duplicate ? 'duplicado' : 'procesado', place_id: place.id, category_id: chosen }).eq('id', open.id);
        await log({ status: 'procesado', place_id: place.id, category_id: chosen }, profileId, text);
        await confirmSaved(chat, place.name, chosen, place.id, duplicate, inGroup, !duplicate);
        return;
      }
    }
    if (open.status === 'esperando_eleccion' && /^[1-3]$/.test(text.trim())) {
      // Eligió escribiendo el número: lo tratamos como si hubiera tocado el botón
      const p = open.pending as { candidates: Candidate[] };
      const cand = p?.candidates?.[Number(text.trim()) - 1];
      if (cand) {
        await db.from('bot_messages').update({ status: 'cancelado' }).eq('id', open.id);
        text = `${cand.name} ${cand.address ?? ''}`;
      }
    }
  }

  if (open && !hasUrl && isSmallTalk(text) && open.status !== 'esperando_nombre') {
    await log({ status: 'recibido' }, profileId, text);
    await say(chat, open.status === 'esperando_eleccion' ? 'Elegí el lugar con los botones de arriba 👆 (o escribí 1, 2 o 3).' : 'Elegí la categoría con los botones de arriba 👆 (o escribila, ej: <i>cena</i>).');
    return;
  }
  if (isSmallTalk(text) && !hasUrl) {
    await log({ status: 'recibido' }, profileId, text);
    await say(chat, '¡De nada! 💜 Cuando quieras, mandame otro lugar.');
    return;
  }
  if (!hasUrl && !/[a-záéíóúñ]/i.test(text)) {
    await log({ status: 'recibido' }, profileId, text);
    await say(chat, looksLikePhone(text) ? 'Ya te tengo registrado, no hace falta el número 😊 Mandame un lugar.' : `No entendí 🤔\n\n${HELP}`);
    return;
  }

  if (bp.today >= DAILY_LIMIT) {
    await log({ status: 'recibido' }, profileId, text);
    await say(chat, `Por hoy llegaste al máximo de ${DAILY_LIMIT} lugares. Mañana seguimos 🐾 (también podés cargarlos a mano en la app).`);
    return;
  }

  // Varios links en un mensaje: proceso el primero y aviso
  const urls = text.match(/https?:\/\/\S+/g) ?? [];
  if (urls.length > 1) {
    await say(chat, `Me mandaste ${urls.length} links: guardo el primero. Los otros mandámelos de a uno 🙏`);
  }

  await tg('sendChatAction', { chat_id: chat, action: 'typing' });
  // Ciudad donde el grupo guarda más lugares: ayuda cuando mandan solo un perfil de Instagram
  let ciudad: string | null = null;
  if (/instagram\.com/i.test(text) && groupId) {
    const { data: cs } = await db.from('places').select('city').eq('group_id', groupId).not('city', 'is', null).limit(200);
    const cuenta = new Map<string, number>();
    for (const r of cs ?? []) cuenta.set(r.city as string, (cuenta.get(r.city as string) ?? 0) + 1);
    ciudad = [...cuenta.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  }
  const { details, candidates, source, url, category, tags } = await identify(text, bias, ciudad);
  if (open && (open.status === 'esperando_nombre' || open.status === 'esperando_eleccion')) {
    await db.from('bot_messages').update({ status: 'cancelado' }).eq('id', open.id).in('status', ['esperando_nombre', 'esperando_eleccion']);
  }

  if (candidates?.length) {
    const rowId = await log(
      { status: 'esperando_eleccion', detected_url: url, source, pending: { candidates, source, source_url: source === 'instagram' ? url : null, tags, category } },
      profileId,
      text,
    );
    const list = candidates.map((c, i) => `${i + 1}. <b>${esc(c.name)}</b>${c.address ? ` — ${esc(c.address)}` : ''}`).join('\n');
    await say(chat, `Encontré varios lugares parecidos. ¿Cuál es?\n\n${list}`, { reply_markup: candidatesKeyboard(rowId!, candidates) });
    return;
  }

  if (!details) {
    await log({ status: 'esperando_nombre', detected_url: url, source }, profileId, text);
    await say(
      chat,
      source === 'instagram'
        ? 'Instagram no me deja leer esa publicación 😕 ¿Me decís el nombre y la ciudad del lugar?\n\n<i>Tip: compartí el perfil del lugar en vez de la publicación, o mandá el link con el nombre al lado.</i>'
        : url && source === 'texto'
          ? 'Ese link no es de Google Maps ni de Instagram, así que no sé qué lugar es. ¿Me mandás el nombre y la ciudad?'
          : 'No encontré ese lugar 🤔 ¿Me mandás el nombre y la ciudad? Ej: <i>Manolo Mar del Plata</i>',
    );
    return;
  }

  const pending: Pending = { details, source, source_url: source === 'instagram' ? url : null, tags };
  if (category) {
    const { place, duplicate } = await savePlace(profileId, groupId, pending, category);
    await log({ status: duplicate ? 'duplicado' : 'procesado', detected_url: url, source, place_id: place.id, category_id: category }, profileId, text);
    await confirmSaved(chat, place.name, category, place.id, duplicate, inGroup, !duplicate);
    return;
  }

  const { data: existing } = await db.from('places').select('id, name').eq('group_id', groupId).eq('google_place_id', details.google_place_id).maybeSingle();
  if (existing) {
    await log({ status: 'duplicado', detected_url: url, source, place_id: existing.id }, profileId, text);
    await say(chat, `<b>${esc(existing.name)}</b> ya estaba guardado. <a href="${APP_URL}/lugares/${existing.id}">Ver en la app</a>`);
    return;
  }

  const rowId = await log({ status: 'esperando_categoria', detected_url: url, source, pending }, profileId, text);
  await say(chat, `Encontré:\n${placeLine(details)}\n\n¿En qué categoría lo guardo?`, { reply_markup: categoryKeyboard(rowId!) });
}

Deno.serve(async (req) => {
  if (!TOKEN) return new Response('Falta TELEGRAM_BOT_TOKEN', { status: 503 });
  const url = new URL(req.url);

  // Configuración: registra el webhook y los comandos del bot (idempotente)
  if (req.method === 'GET' && url.searchParams.has('setup')) {
    const hook = await tg('setWebhook', {
      url: SELF_URL,
      secret_token: await webhookSecret(),
      allowed_updates: ['message', 'callback_query'],
      drop_pending_updates: true,
    });
    await tg('setMyCommands', {
      commands: [
        { command: 'ayuda', description: 'Cómo guardar un lugar' },
        { command: 'grupo', description: 'Elegir en qué grupo guardo' },
        { command: 'app', description: 'Cómo tener la app en el celular' },
      ],
    });
    await tg('setMyDescription', {
      description:
        'Guardá lugares para ir con tu pareja o tus amigos. Mandame un link de Google Maps, un perfil de Instagram o el nombre del lugar y lo guardo en ¿Dónde vamos?',
    });
    await tg('setMyShortDescription', { short_description: 'Mandame un lugar y lo guardo en ¿Dónde vamos? 🐾' });
    const me = await tg('getMe', {});
    return Response.json({ webhook: hook.ok === true, bot: me.result?.username ?? null });
  }
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  if (req.headers.get('x-telegram-bot-api-secret-token') !== (await webhookSecret())) {
    return new Response('Forbidden', { status: 403 });
  }

  let update;
  try {
    update = await req.json();
  } catch {
    return new Response('Bad request', { status: 400 });
  }

  const work = (async () => {
    try {
      await handle(update);
    } catch (e) {
      console.error('Error procesando update', e);
      const chat = update.message?.chat?.id ?? update.callback_query?.message?.chat?.id;
      if (chat) await say(chat, 'Uy, algo falló de mi lado 🙈 Probá de nuevo en un ratito.').catch(() => {});
    }
  })();
  // @ts-ignore EdgeRuntime existe en Supabase
  if (typeof EdgeRuntime !== 'undefined') EdgeRuntime.waitUntil(work);
  else await work;
  return new Response('OK');
});
