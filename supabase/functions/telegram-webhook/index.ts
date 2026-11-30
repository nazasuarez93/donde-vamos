// ¿Dónde vamos? — Bot de Telegram
// Recibe links de Google Maps, publicaciones de Instagram o nombre + ciudad, identifica el lugar,
// pregunta la categoría con botones y lo guarda en la app. Cada persona se vincula una sola vez
// compartiendo su número de teléfono, que tiene que coincidir con el de su perfil.
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import {
  APP_URL,
  CATEGORIES,
  type Category,
  type Pending,
  categoryFrom,
  db,
  env,
  identify,
  savePlace,
} from '../_shared/lugares.ts';

const TOKEN = env('TELEGRAM_BOT_TOKEN');
const API = `https://api.telegram.org/bot${TOKEN}`;
const SELF_URL = `${env('SUPABASE_URL')}/functions/v1/telegram-webhook`;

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

const HELP =
  'Mandame:\n• Un link de <b>Google Maps</b>\n• Una publicación de <b>Instagram</b>\n• O el <b>nombre y la ciudad</b> de un lugar\n\n' +
  'Podés sumar la categoría (desayuno, almuerzo, merienda, cena o evento) y etiquetas con #, por ejemplo: <i>cena #cita</i>.';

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

const APP_HOST = APP_URL.replace('https://', '');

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

const DAILY_LIMIT = 40;

type BotProfile = { group_id: string | null; group_name: string | null; groups: { id: string; name: string }[]; today: number };

async function botProfile(profileId: string): Promise<BotProfile> {
  const { data } = await db.rpc('bot_profile', { p_profile: profileId });
  return (data ?? { group_id: null, group_name: null, groups: [], today: 0 }) as BotProfile;
}

function askGroup(chat: number, bp: BotProfile, intro: string) {
  return say(chat, intro, {
    reply_markup: {
      inline_keyboard: bp.groups.map((g) => [
        { text: (g.id === bp.group_id ? '✓ ' : '') + g.name, callback_data: `grp:${g.id}` },
      ]),
    },
  });
}

function askContact(chat: number) {
  return say(
    chat,
    '¡Hola! Soy el bot de <b>¿Dónde vamos?</b> 🐾\nPara saber quién sos, tocá el botón de abajo y compartí tu número. Tiene que ser el mismo que cargaste en tu perfil de la app.',
    {
      reply_markup: {
        keyboard: [[{ text: '📱 Compartir mi número', request_contact: true }]],
        one_time_keyboard: true,
        resize_keyboard: true,
      },
    },
  );
}

function askCategory(chat: number, placeName: string) {
  const cats = Object.keys(CATEGORIES) as Category[];
  return say(chat, `Encontré <b>${esc(placeName)}</b>. ¿En qué categoría lo guardo?`, {
    reply_markup: {
      inline_keyboard: [
        cats.slice(0, 3).map((c) => ({ text: CATEGORIES[c], callback_data: `cat:${c}` })),
        cats.slice(3).map((c) => ({ text: CATEGORIES[c], callback_data: `cat:${c}` })),
      ],
    },
  });
}

function confirmSaved(chat: number, name: string, category: Category, id: string, duplicate: boolean, where = '') {
  const link = `${APP_URL}/lugares/${id}`;
  return say(
    chat,
    duplicate
      ? `<b>${esc(name)}</b> ya estaba guardado. <a href="${link}">Ver en la app</a>`
      : `¡Listo! Guardé <b>${esc(name)}</b> en <b>${CATEGORIES[category]}</b>${where}.\n<a href="${link}">Ver en la app</a> · si la categoría no es esa, cambiala desde ahí.`,
  );
}

async function openConversation(key: string) {
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { data } = await db
    .from('bot_messages')
    .select('id, status, pending, group_id')
    .eq('phone', key)
    .in('status', ['esperando_categoria', 'esperando_nombre'])
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  return data;
}

// deno-lint-ignore no-explicit-any
async function handle(update: any) {
  let groupId: string | null = null;
  const msg = update.message ?? update.callback_query?.message;
  const chat: number | undefined = msg?.chat?.id;
  if (!chat || msg.chat.type !== 'private') return;
  const key = `tg:${chat}`;
  const updateKey = `tg:${update.update_id}`;

  const { data: dup } = await db.from('bot_messages').select('id').eq('wa_message_id', updateKey).maybeSingle();
  if (dup) return; // reintento de Telegram

  const log = async (row: Record<string, unknown>, profileId: string | null, body: string) => {
    await db.from('bot_messages').insert({ wa_message_id: updateKey, phone: key, channel: 'telegram', profile_id: profileId, group_id: groupId, body, ...row });
  };

  // Vincular: comparte su contacto (tiene que ser el propio)
  const contact = update.message?.contact;
  if (contact) {
    if (contact.user_id !== update.message.from?.id) {
      await say(chat, 'Necesito tu propio número: tocá el botón “Compartir mi número”.');
      return;
    }
    const { data: linked } = await db.rpc('link_telegram', { p_phone: contact.phone_number, p_chat_id: chat });
    await log({ status: linked ? 'procesado' : 'no_identificado' }, linked ?? null, 'contacto');
    if (!linked) {
      await say(chat, `No encontré ese número en ¿Dónde vamos?.\n\n${SIGN_UP}`, {
        reply_markup: {
          keyboard: [[{ text: '📱 Compartir mi número', request_contact: true }]],
          one_time_keyboard: true,
          resize_keyboard: true,
        },
      });
      return;
    }
    await say(chat, await welcome(linked), { reply_markup: { remove_keyboard: true } });
    await say(chat, INSTALL);
    return;
  }

  const { data: profileId } = await db.rpc('profile_by_telegram', { p_chat_id: chat });
  if (!profileId) {
    await log({ status: 'no_identificado' }, null, update.message?.text ?? '');
    await askContact(chat);
    return;
  }

  const bp = await botProfile(profileId);
  groupId = bp.group_id;
  const many = bp.groups.length > 1;
  const inGroup = many && bp.group_name ? ` (grupo <b>${esc(bp.group_name)}</b>)` : '';

  // Elegir grupo
  if (update.callback_query?.data?.startsWith('grp:')) {
    const cq = update.callback_query;
    await tg('answerCallbackQuery', { callback_query_id: cq.id });
    const target = cq.data.slice(4);
    const ok = (await db.rpc('bot_set_group', { p_profile: profileId, p_group: target })).data;
    const name = bp.groups.find((g) => g.id === target)?.name ?? '';
    await tg('editMessageReplyMarkup', { chat_id: chat, message_id: msg.message_id, reply_markup: { inline_keyboard: [] } });
    await say(chat, ok ? `Listo, ahora guardo en <b>${esc(name)}</b>.` : 'No pude cambiar de grupo.');
    return;
  }
  const typed: string = (update.message?.text ?? '').trim();
  if (/^\/grupo\b/i.test(typed)) {
    await log({ status: 'recibido' }, profileId, typed);
    if (!bp.groups.length) {
      await say(chat, `Todavía no estás en ningún grupo. Creá uno en <a href="${APP_URL}/bienvenida">la app</a> o abrí el link de invitación que te pasaron.`);
    } else if (!many) {
      await say(chat, `Guardo todo en <b>${esc(bp.group_name ?? bp.groups[0].name)}</b>. Si te sumás a otro grupo, acá vas a poder elegir.`);
    } else {
      await askGroup(chat, bp, '¿En qué grupo guardo los lugares?');
    }
    return;
  }
  if (!groupId) {
    await log({ status: 'no_identificado' }, profileId, typed);
    if (bp.groups.length) await askGroup(chat, bp, 'Elegí en qué grupo guardo los lugares:');
    else await say(chat, `Todavía no estás en ningún grupo. Creá uno en <a href="${APP_URL}/bienvenida">la app</a> o abrí el link de invitación que te pasaron.`);
    return;
  }

  // Botón de categoría
  if (update.callback_query) {
    const cq = update.callback_query;
    await tg('answerCallbackQuery', { callback_query_id: cq.id });
    const data: string = cq.data ?? '';
    const open = await openConversation(key);
    if (!data.startsWith('cat:') || open?.status !== 'esperando_categoria' || !open.pending) {
      await say(chat, 'Esa pregunta ya venció. Mandame el lugar de nuevo.');
      return;
    }
    const chosen = data.slice(4) as Category;
    await tg('editMessageReplyMarkup', { chat_id: chat, message_id: msg.message_id, reply_markup: { inline_keyboard: [] } });
    groupId = open.group_id ?? groupId;
    const { place, duplicate } = await savePlace(profileId, groupId!, open.pending as Pending, chosen);
    await db.from('bot_messages').update({ status: duplicate ? 'duplicado' : 'procesado', place_id: place.id, category_id: chosen }).eq('id', open.id);
    await log({ status: 'procesado', place_id: place.id, category_id: chosen }, profileId, data);
    await confirmSaved(chat, place.name, chosen, place.id, duplicate, inGroup);
    return;
  }

  const text: string = (update.message?.text ?? update.message?.caption ?? '').trim();
  if (/^\/app\b/i.test(text)) {
    await log({ status: 'recibido' }, profileId, text);
    await say(chat, INSTALL);
    return;
  }
  if (!text || /^\/(start|ayuda|help)\b/i.test(text) || /^(hola|ayuda|help|\?)\b/i.test(text)) {
    await log({ status: 'recibido' }, profileId, text);
    await say(chat, `¡Hola! ${HELP}`);
    return;
  }

  // Respuesta escrita a la pregunta de categoría
  const open = await openConversation(key);
  if (open?.status === 'esperando_categoria' && open.pending && !/https?:\/\//.test(text)) {
    const chosen = categoryFrom(text);
    if (chosen) {
      groupId = open.group_id ?? groupId;
      const { place, duplicate } = await savePlace(profileId, groupId!, open.pending as Pending, chosen);
      await db.from('bot_messages').update({ status: duplicate ? 'duplicado' : 'procesado', place_id: place.id, category_id: chosen }).eq('id', open.id);
      await log({ status: 'procesado', place_id: place.id, category_id: chosen }, profileId, text);
      await confirmSaved(chat, place.name, chosen, place.id, duplicate, inGroup);
      return;
    }
  }

  if (bp.today >= DAILY_LIMIT) {
    await log({ status: 'recibido' }, profileId, text);
    await say(chat, `Por hoy llegaste al máximo de ${DAILY_LIMIT} lugares. Mañana seguimos 🐾 (también podés cargarlos a mano en la app).`);
    return;
  }

  await tg('sendChatAction', { chat_id: chat, action: 'typing' });
  const { details, source, url, category, tags } = await identify(text);
  if (open?.status === 'esperando_nombre' && !url) await db.from('bot_messages').update({ status: 'procesado' }).eq('id', open.id);

  if (!details) {
    await log({ status: 'esperando_nombre', detected_url: url, source }, profileId, text);
    await say(
      chat,
      source === 'instagram'
        ? 'Instagram no me deja leer esa publicación 😕 ¿Me decís el nombre y la ciudad del lugar?\n\n<i>Tip: la próxima mandá el link con el nombre al lado, por ejemplo: link + "Manolo Mar del Plata".</i>'
        : 'No encontré ese lugar. ¿Me mandás el nombre y la ciudad?',
    );
    return;
  }

  const pending: Pending = { details, source, source_url: source === 'instagram' ? url : null, tags };
  if (category) {
    const { place, duplicate } = await savePlace(profileId, groupId, pending, category);
    await log({ status: duplicate ? 'duplicado' : 'procesado', detected_url: url, source, place_id: place.id, category_id: category }, profileId, text);
    await confirmSaved(chat, place.name, category, place.id, duplicate, inGroup);
    return;
  }

  const { data: existing } = await db
    .from('places')
    .select('id, name')
    .eq('group_id', groupId)
    .eq('google_place_id', details.google_place_id)
    .maybeSingle();
  if (existing) {
    await log({ status: 'duplicado', detected_url: url, source, place_id: existing.id }, profileId, text);
    await say(chat, `<b>${esc(existing.name)}</b> ya estaba guardado. <a href="${APP_URL}/lugares/${existing.id}">Ver en la app</a>`);
    return;
  }

  await log({ status: 'esperando_categoria', detected_url: url, source, pending }, profileId, text);
  await askCategory(chat, [details.name, details.city].filter(Boolean).join(', '));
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
    await tg('setMyCommands', { commands: [
        { command: 'ayuda', description: 'Cómo guardar un lugar' },
        { command: 'app', description: 'Cómo tener la app en el celular' },
        { command: 'grupo', description: 'Elegir en qué grupo guardo' },
      ] });
    await tg('setMyDescription', {
      description: 'Mandame un link de Google Maps, una publicación de Instagram o el nombre de un lugar y lo guardo en ¿Dónde vamos?',
    });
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
      if (chat) await say(chat, 'Uy, algo falló al guardar. Probá de nuevo en un rato.').catch(() => {});
    }
  })();
  // @ts-ignore EdgeRuntime existe en Supabase
  if (typeof EdgeRuntime !== 'undefined') EdgeRuntime.waitUntil(work);
  else await work;
  return new Response('OK');
});
