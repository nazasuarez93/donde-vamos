// ¿Dónde vamos? — Bot de WhatsApp (Meta Cloud API)
// Recibe links de Google Maps o publicaciones de Instagram, identifica el lugar con
// Google Places (y Claude para Instagram), pregunta la categoría y lo guarda en la app.
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

const env = (k: string) => Deno.env.get(k) ?? '';
const APP_URL = env('APP_URL') || 'https://donde-vamos-gules.vercel.app';
const GRAPH = `https://graph.facebook.com/${env('WHATSAPP_API_VERSION') || 'v23.0'}`;
const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'));

type Category = 'desayuno' | 'almuerzo' | 'merienda' | 'cena' | 'evento';
const CATEGORIES: Record<Category, string> = {
  desayuno: 'Desayuno',
  almuerzo: 'Almuerzo',
  merienda: 'Merienda',
  cena: 'Cena',
  evento: 'Evento',
};

type Details = {
  google_place_id: string;
  name: string;
  address: string | null;
  city: string | null;
  country: string | null;
  lat: number | null;
  lng: number | null;
  maps_url: string | null;
  website: string | null;
  phone: string | null;
  price_level: number | null;
  photo_url: string | null;
  opening_hours: string[] | null;
};

type Pending = { details: Details; source: 'instagram' | 'maps' | 'texto'; source_url: string | null; tags: string[] };

// ---------- WhatsApp ----------
async function send(to: string, payload: Record<string, unknown>) {
  const res = await fetch(`${GRAPH}/${env('WHATSAPP_PHONE_NUMBER_ID')}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env('WHATSAPP_TOKEN')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to, ...payload }),
  });
  if (!res.ok) console.error('WhatsApp send error', res.status, await res.text());
}
const sendText = (to: string, body: string) => send(to, { type: 'text', text: { body, preview_url: false } });

function askCategory(to: string, placeName: string) {
  return send(to, {
    type: 'interactive',
    interactive: {
      type: 'list',
      body: { text: `Encontré *${placeName}*. ¿En qué categoría lo guardo?` },
      action: {
        button: 'Elegir categoría',
        sections: [
          {
            title: 'Categorías',
            rows: (Object.keys(CATEGORIES) as Category[]).map((c) => ({ id: `cat:${c}`, title: CATEGORIES[c] })),
          },
        ],
      },
    },
  });
}

async function validSignature(req: Request, raw: string) {
  const secret = env('WHATSAPP_APP_SECRET');
  if (!secret) return true; // sin secreto configurado no se valida (solo en pruebas)
  const header = req.headers.get('x-hub-signature-256') ?? '';
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(raw));
  const hex = Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, '0')).join('');
  return header === `sha256=${hex}`;
}

// ---------- Google Places ----------
const PLACES = 'https://places.googleapis.com/v1';
const PRICE: Record<string, number> = {
  PRICE_LEVEL_FREE: 0,
  PRICE_LEVEL_INEXPENSIVE: 1,
  PRICE_LEVEL_MODERATE: 2,
  PRICE_LEVEL_EXPENSIVE: 3,
  PRICE_LEVEL_VERY_EXPENSIVE: 4,
};

async function searchPlace(query: string, bias?: { lat: number; lng: number }): Promise<string | null> {
  const body: Record<string, unknown> = { textQuery: query, languageCode: 'es', regionCode: 'AR', pageSize: 1 };
  if (bias) body.locationBias = { circle: { center: { latitude: bias.lat, longitude: bias.lng }, radius: 500 } };
  const res = await fetch(`${PLACES}/places:searchText`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': env('GOOGLE_PLACES_API_KEY'), 'X-Goog-FieldMask': 'places.id' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    console.error('Places search', res.status, await res.text());
    return null;
  }
  const data = await res.json();
  return data.places?.[0]?.id ?? null;
}

async function placeDetails(id: string): Promise<Details | null> {
  const res = await fetch(`${PLACES}/places/${encodeURIComponent(id)}?languageCode=es&regionCode=AR`, {
    headers: {
      'X-Goog-Api-Key': env('GOOGLE_PLACES_API_KEY'),
      'X-Goog-FieldMask':
        'id,displayName,formattedAddress,shortFormattedAddress,addressComponents,location,googleMapsUri,websiteUri,nationalPhoneNumber,priceLevel,photos,regularOpeningHours.weekdayDescriptions',
    },
  });
  if (!res.ok) {
    console.error('Places details', res.status, await res.text());
    return null;
  }
  // deno-lint-ignore no-explicit-any
  const p: any = await res.json();
  // deno-lint-ignore no-explicit-any
  const comp = (t: string) => p.addressComponents?.find((c: any) => c.types.includes(t))?.longText ?? null;
  const street = [comp('route'), comp('street_number')].filter(Boolean).join(' ') || null;
  let photo_url: string | null = null;
  if (p.photos?.[0]?.name) {
    const ph = await fetch(`${PLACES}/${p.photos[0].name}/media?maxWidthPx=900&skipHttpRedirect=true&key=${env('GOOGLE_PLACES_API_KEY')}`);
    if (ph.ok) photo_url = (await ph.json()).photoUri ?? null;
  }
  return {
    google_place_id: p.id,
    name: p.displayName?.text ?? 'Sin nombre',
    address: street ?? p.shortFormattedAddress ?? p.formattedAddress ?? null,
    city: comp('locality') ?? comp('administrative_area_level_2') ?? comp('administrative_area_level_1'),
    country: comp('country'),
    lat: p.location?.latitude ?? null,
    lng: p.location?.longitude ?? null,
    maps_url: p.googleMapsUri ?? null,
    website: p.websiteUri ?? null,
    phone: p.nationalPhoneNumber ?? null,
    price_level: p.priceLevel ? PRICE[p.priceLevel] ?? null : null,
    photo_url,
    opening_hours: p.regularOpeningHours?.weekdayDescriptions ?? null,
  };
}

// ---------- Resolver links ----------
async function expandUrl(url: string) {
  try {
    const res = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0' } });
    await res.body?.cancel();
    return res.url || url;
  } catch {
    return url;
  }
}

async function fromMaps(url: string): Promise<Details | null> {
  const full = decodeURIComponent(await expandUrl(url));
  const coords = full.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) ?? full.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  const bias = coords ? { lat: Number(coords[1]), lng: Number(coords[2]) } : undefined;
  const byPath = full.match(/\/maps\/place\/([^/@?]+)/)?.[1]?.replace(/\+/g, ' ');
  const byQuery = new URL(full).searchParams.get('q') ?? new URL(full).searchParams.get('query');
  const query = byPath ?? byQuery;
  if (!query && !bias) return null;
  const id = await searchPlace(query ?? `${bias!.lat},${bias!.lng}`, bias);
  return id ? placeDetails(id) : null;
}

async function instagramText(url: string) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'facebookexternalhit/1.1', 'Accept-Language': 'es' } });
    const html = await res.text();
    const meta = (p: string) => html.match(new RegExp(`<meta[^>]+property="${p}"[^>]+content="([^"]*)"`, 'i'))?.[1] ?? '';
    const decode = (s: string) => s.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&');
    return decode(`${meta('og:title')}\n${meta('og:description')}`).trim();
  } catch {
    return '';
  }
}

/** Le pide a Claude el nombre y la ciudad del lugar a partir del texto de la publicación. */
async function extractPlace(text: string, hint: string): Promise<{ name: string; city: string | null } | null> {
  if (!env('ANTHROPIC_API_KEY') || !text) return null;
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': env('ANTHROPIC_API_KEY'), 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({
      model: env('ANTHROPIC_MODEL') || 'claude-haiku-5-5',
      max_tokens: 200,
      system:
        'Extraés el lugar (restaurante, bar, café, evento o atracción) del que habla una publicación de Instagram. Respondé SOLO con JSON: {"name": string|null, "city": string|null}. Si no hay un lugar concreto, name es null. No inventes.',
      messages: [{ role: 'user', content: `Publicación:\n${text.slice(0, 3000)}\n\nMensaje del usuario: ${hint.slice(0, 300)}` }],
    }),
  });
  if (!res.ok) {
    console.error('Claude', res.status, await res.text());
    return null;
  }
  const data = await res.json();
  const out = (data.content?.[0]?.text ?? '').match(/\{[\s\S]*\}/)?.[0];
  try {
    const j = JSON.parse(out ?? '{}');
    return j.name ? { name: String(j.name), city: j.city ? String(j.city) : null } : null;
  } catch {
    return null;
  }
}

// ---------- Guardado ----------
async function savePlace(profileId: string, pending: Pending, category: Category) {
  const d = pending.details;
  const { data: existing } = await db.from('places').select('id, name, category_id').eq('google_place_id', d.google_place_id).maybeSingle();
  if (existing) return { place: existing, duplicate: true };
  const { data, error } = await db
    .from('places')
    .insert({ ...d, category_id: category, added_by: profileId, source: pending.source === 'texto' ? 'manual' : pending.source, source_url: pending.source_url })
    .select('id, name, category_id')
    .single();
  if (error) throw error;
  for (const tag of pending.tags) {
    let tagId = (await db.from('tags').select('id').ilike('name', tag.replace(/[%_]/g, '\\$&')).limit(1).maybeSingle()).data?.id;
    if (!tagId) tagId = (await db.from('tags').insert({ name: tag, created_by: profileId }).select('id').single()).data?.id;
    if (tagId) await db.from('place_tags').upsert({ place_id: data.id, tag_id: tagId });
  }
  return { place: data, duplicate: false };
}

function categoryFrom(text: string): Category | null {
  const t = text.toLowerCase();
  return (Object.keys(CATEGORIES) as Category[]).find((c) => new RegExp(`\\b${c}\\b`).test(t)) ?? null;
}
const tagsFrom = (text: string) => Array.from(new Set((text.match(/#([\p{L}\p{N}_-]{2,30})/gu) ?? []).map((t) => t.slice(1).toLowerCase())));

async function confirmSaved(to: string, name: string, category: Category, id: string, duplicate: boolean) {
  const link = `${APP_URL}/lugares/${id}`;
  await sendText(
    to,
    duplicate
      ? `*${name}* ya estaba guardado. Lo podés ver acá: ${link}`
      : `Listo, guardé *${name}* en *${CATEGORIES[category]}*.\n${link}\nSi la categoría no es esa, cambiala desde la app.`,
  );
}

// ---------- Procesamiento de un mensaje ----------
// deno-lint-ignore no-explicit-any
async function handle(msg: any) {
  const from: string = msg.from;
  const { data: dup } = await db.from('bot_messages').select('id').eq('wa_message_id', msg.id).maybeSingle();
  if (dup) return; // reintento de Meta

  const { data: profileId } = await db.rpc('profile_by_whatsapp', { p_phone: from });
  const text: string = msg.text?.body ?? '';
  const reply = msg.interactive?.list_reply?.id ?? msg.interactive?.button_reply?.id ?? '';

  const log = async (row: Record<string, unknown>) => {
    const { data } = await db.from('bot_messages').insert({ wa_message_id: msg.id, phone: from, profile_id: profileId, body: text || reply, ...row }).select('id').single();
    return data?.id as string | undefined;
  };

  if (!profileId) {
    await log({ status: 'no_identificado' });
    await sendText(from, 'No reconozco este número. Cargalo en tu perfil de ¿Dónde vamos? para poder guardar lugares desde acá.');
    return;
  }

  // Conversación pendiente (últimas 24 h)
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { data: open } = await db
    .from('bot_messages')
    .select('id, status, pending')
    .eq('phone', from)
    .in('status', ['esperando_categoria', 'esperando_nombre'])
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  // 1) Respuesta de categoría
  const chosen = (reply.startsWith('cat:') ? (reply.slice(4) as Category) : null) ?? (open?.status === 'esperando_categoria' && !/https?:\/\//.test(text) ? categoryFrom(text) : null);
  if (chosen && open?.status === 'esperando_categoria' && open.pending) {
    const { place, duplicate } = await savePlace(profileId, open.pending as Pending, chosen);
    await db.from('bot_messages').update({ status: duplicate ? 'duplicado' : 'procesado', place_id: place.id, category_id: chosen }).eq('id', open.id);
    await log({ status: 'procesado', place_id: place.id, category_id: chosen });
    await confirmSaved(from, place.name, chosen, place.id, duplicate);
    return;
  }

  // 2) Ayuda
  if (!text) {
    await log({ status: 'recibido' });
    await sendText(from, 'Mandame un link de Google Maps o de una publicación de Instagram y lo guardo en ¿Dónde vamos?');
    return;
  }
  if (/^(hola|ayuda|help|\?)\b/i.test(text.trim()) && !/https?:\/\//.test(text)) {
    await log({ status: 'recibido' });
    await sendText(
      from,
      '¡Hola! Mandame:\n• Un link de Google Maps\n• Una publicación de Instagram\n• O el nombre y la ciudad de un lugar\n\nPodés sumar la categoría (desayuno, almuerzo, merienda, cena o evento) y etiquetas con #, por ejemplo: "cena #cita".',
    );
    return;
  }

  // 3) Identificar el lugar
  const url = text.match(/https?:\/\/\S+/)?.[0] ?? null;
  const category = categoryFrom(text);
  const tags = tagsFrom(text);
  let details: Details | null = null;
  let source: Pending['source'] = 'texto';

  if (url && /(maps\.app\.goo\.gl|goo\.gl\/maps|google\.[a-z.]+\/maps|maps\.google\.)/i.test(url)) {
    source = 'maps';
    details = await fromMaps(url);
  } else if (url && /instagram\.com/i.test(url)) {
    source = 'instagram';
    const post = await instagramText(url);
    const found = await extractPlace(post, text.replace(url, ''));
    if (found) {
      const id = await searchPlace([found.name, found.city].filter(Boolean).join(' '));
      details = id ? await placeDetails(id) : null;
    }
  } else if (!url) {
    // Texto libre: nombre y ciudad (o respuesta a "¿qué lugar es?")
    const query = text.replace(/#[\p{L}\p{N}_-]+/gu, '').replace(new RegExp(`\\b(${Object.keys(CATEGORIES).join('|')})\\b`, 'gi'), '').trim();
    if (query.length >= 3) {
      const id = await searchPlace(query);
      details = id ? await placeDetails(id) : null;
    }
    if (open?.status === 'esperando_nombre') await db.from('bot_messages').update({ status: 'procesado' }).eq('id', open.id);
  }

  if (!details) {
    await log({ status: 'esperando_nombre', detected_url: url, source });
    await sendText(
      from,
      source === 'instagram'
        ? 'No pude identificar el lugar de esa publicación. ¿Me decís el nombre y la ciudad?'
        : 'No encontré ese lugar. ¿Me mandás el nombre y la ciudad?',
    );
    return;
  }

  const pending: Pending = { details, source, source_url: source === 'instagram' ? url : null, tags };
  if (category) {
    const { place, duplicate } = await savePlace(profileId, pending, category);
    await log({ status: duplicate ? 'duplicado' : 'procesado', detected_url: url, source, place_id: place.id, category_id: category });
    await confirmSaved(from, place.name, category, place.id, duplicate);
    return;
  }

  // Ya existe: no hace falta preguntar categoría
  const { data: existing } = await db.from('places').select('id, name, category_id').eq('google_place_id', details.google_place_id).maybeSingle();
  if (existing) {
    await log({ status: 'duplicado', detected_url: url, source, place_id: existing.id });
    await sendText(from, `*${existing.name}* ya estaba guardado: ${APP_URL}/lugares/${existing.id}`);
    return;
  }

  await log({ status: 'esperando_categoria', detected_url: url, source, pending });
  await askCategory(from, [details.name, details.city].filter(Boolean).join(', '));
}

// ---------- Servidor ----------
Deno.serve(async (req) => {
  const url = new URL(req.url);

  // Verificación del webhook (Meta)
  if (req.method === 'GET') {
    if (url.searchParams.get('hub.mode') === 'subscribe' && url.searchParams.get('hub.verify_token') === env('WHATSAPP_VERIFY_TOKEN') && env('WHATSAPP_VERIFY_TOKEN')) {
      return new Response(url.searchParams.get('hub.challenge') ?? '', { status: 200 });
    }
    return new Response('Forbidden', { status: 403 });
  }
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  const raw = await req.text();
  if (!(await validSignature(req, raw))) return new Response('Invalid signature', { status: 401 });

  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response('Bad request', { status: 400 });
  }
  // deno-lint-ignore no-explicit-any
  const messages = (body.entry ?? []).flatMap((e: any) => (e.changes ?? []).flatMap((c: any) => c.value?.messages ?? []));

  // Responder rápido a Meta y procesar en segundo plano
  const work = (async () => {
    for (const m of messages) {
      try {
        await handle(m);
      } catch (e) {
        console.error('Error procesando mensaje', e);
        try {
          await sendText(m.from, 'Uy, algo falló al guardar. Probá de nuevo en un rato.');
        } catch {
          /* nada */
        }
      }
    }
  })();
  // @ts-ignore EdgeRuntime existe en Supabase
  if (typeof EdgeRuntime !== 'undefined') EdgeRuntime.waitUntil(work);
  else await work;

  return new Response('OK', { status: 200 });
});
