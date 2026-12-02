// Lógica compartida de los bots de ¿Dónde vamos?: identificar lugares (Google Places,
// Instagram + Claude) y guardarlos en la base.
import { createClient } from 'npm:@supabase/supabase-js@2';

export const env = (k: string) => Deno.env.get(k) ?? '';
export const APP_URL = env('APP_URL') || 'https://donde-vamos-app.vercel.app';
export const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'));

export type Category = 'desayuno' | 'almuerzo' | 'merienda' | 'cena' | 'evento';
export const CATEGORIES: Record<Category, string> = {
  desayuno: 'Desayuno',
  almuerzo: 'Almuerzo',
  merienda: 'Merienda',
  cena: 'Cena',
  evento: 'Evento',
};

export type Details = {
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

export type Pending = { details: Details; source: 'instagram' | 'maps' | 'texto'; source_url: string | null; tags: string[] };

// ---------- Google Places ----------
const PLACES = 'https://places.googleapis.com/v1';
const PRICE: Record<string, number> = {
  PRICE_LEVEL_FREE: 0,
  PRICE_LEVEL_INEXPENSIVE: 1,
  PRICE_LEVEL_MODERATE: 2,
  PRICE_LEVEL_EXPENSIVE: 3,
  PRICE_LEVEL_VERY_EXPENSIVE: 4,
};

export async function searchPlace(query: string, bias?: { lat: number; lng: number }): Promise<string | null> {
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

export type Candidate = { id: string; name: string; address: string | null };

/** Hasta `max` lugares posibles para una búsqueda, con nombre y dirección para elegir. */
export async function searchCandidates(query: string, bias?: { lat: number; lng: number }, max = 3): Promise<Candidate[]> {
  const body: Record<string, unknown> = { textQuery: query, languageCode: 'es', regionCode: 'AR', pageSize: max };
  if (bias) body.locationBias = { circle: { center: { latitude: bias.lat, longitude: bias.lng }, radius: 2000 } };
  const res = await fetch(`${PLACES}/places:searchText`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': env('GOOGLE_PLACES_API_KEY'),
      'X-Goog-FieldMask': 'places.id,places.displayName,places.shortFormattedAddress,places.formattedAddress',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    console.error('Places candidates', res.status, await res.text());
    return [];
  }
  const data = await res.json();
  // deno-lint-ignore no-explicit-any
  return (data.places ?? []).map((p: any) => ({
    id: p.id,
    name: p.displayName?.text ?? 'Sin nombre',
    address: p.shortFormattedAddress ?? p.formattedAddress ?? null,
  }));
}

export const norm = (s: string) =>
  s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim();

const GENERIC = new Set(['the', 'las', 'los', 'del', 'de', 'la', 'el', 'cafe', 'bar', 'resto', 'restaurante', 'restaurant', 'y', 'and']);

/** El nombre del lugar aparece completo en lo que escribió la persona (ej: "Manolo Mar del Plata" → "Manolo"). */
export function strongMatch(c: Candidate, query: string) {
  const q = norm(query);
  const words = norm(c.name).split(' ').filter((w) => w.length > 1 && !GENERIC.has(w));
  return words.length > 0 && words.every((w) => q.includes(w));
}

/** Decide si con la búsqueda alcanza para elegir un lugar o hay que preguntar. */
async function resolve(query: string, bias?: { lat: number; lng: number }): Promise<{ details: Details | null; candidates?: Candidate[] }> {
  const cands = await searchCandidates(query, bias);
  if (!cands.length) return { details: null };
  const sure = cands.length === 1 || (strongMatch(cands[0], query) && !(cands[1] && strongMatch(cands[1], query)));
  if (sure) return { details: await placeDetails(cands[0].id) };
  return { details: null, candidates: cands };
}

export async function placeDetails(id: string): Promise<Details | null> {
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
export async function expandUrl(url: string) {
  try {
    const res = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0' } });
    await res.body?.cancel();
    return res.url || url;
  } catch {
    return url;
  }
}

export async function fromMaps(url: string): Promise<Details | null> {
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

export async function instagramText(url: string) {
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

/** Sin poder leer Instagram: Claude separa el nombre de la cuenta en palabras (clubmele → "Club Mele"). */
export async function nameFromUsername(username: string): Promise<string[]> {
  if (!env('ANTHROPIC_API_KEY')) return [];
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': env('ANTHROPIC_API_KEY'), 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: env('ANTHROPIC_MODEL') || 'claude-haiku-5-5',
        max_tokens: 120,
        system:
          'Te paso el nombre de usuario de Instagram de un local (bar, café, restaurante, tienda o evento). Devolvé cómo se escribiría probablemente el nombre del local, separando las palabras y sacando sufijos como "ok", "oficial", "ar", "mdp", "bar" solo si sobran. Respondé SOLO con JSON: {"nombres": [string, string]} con hasta 2 variantes, la más probable primero.',
        messages: [{ role: 'user', content: `@${username.slice(0, 60)}` }],
      }),
    });
    if (!res.ok) return [];
    const data = await res.json();
    const j = JSON.parse((data.content?.[0]?.text ?? '').match(/\{[\s\S]*\}/)?.[0] ?? '{}');
    return Array.isArray(j.nombres) ? j.nombres.map(String).filter((n: string) => n.trim().length >= 2).slice(0, 2) : [];
  } catch {
    return [];
  }
}

/** Le pide a Claude el nombre y la ciudad del lugar a partir del texto de la publicación. */
export async function extractPlace(text: string, hint: string): Promise<{ name: string; city: string | null } | null> {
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
export async function savePlace(profileId: string, groupId: string, pending: Pending, category: Category) {
  const d = pending.details;
  const { data: existing } = await db
    .from('places')
    .select('id, name, category_id')
    .eq('group_id', groupId)
    .eq('google_place_id', d.google_place_id)
    .maybeSingle();
  if (existing) return { place: existing, duplicate: true };
  const { data, error } = await db
    .from('places')
    .insert({ ...d, group_id: groupId, category_id: category, added_by: profileId, source: pending.source === 'texto' ? 'manual' : pending.source, source_url: pending.source_url })
    .select('id, name, category_id')
    .single();
  if (error) throw error;
  for (const tag of pending.tags) {
    let tagId = (await db.from('tags').select('id').eq('group_id', groupId).ilike('name', tag.replace(/[%_]/g, '\\$&')).limit(1).maybeSingle()).data?.id;
    if (!tagId) tagId = (await db.from('tags').insert({ name: tag, group_id: groupId, created_by: profileId }).select('id').single()).data?.id;
    if (tagId) await db.from('place_tags').upsert({ place_id: data.id, tag_id: tagId });
  }
  return { place: data, duplicate: false };
}

export function categoryFrom(text: string): Category | null {
  const t = text.toLowerCase();
  return (Object.keys(CATEGORIES) as Category[]).find((c) => new RegExp(`\\b${c}\\b`).test(t)) ?? null;
}
export const tagsFrom = (text: string) => Array.from(new Set((text.match(/#([\p{L}\p{N}_-]{2,30})/gu) ?? []).map((t) => t.slice(1).toLowerCase())));


export type Identified = {
  details: Details | null;
  candidates?: Candidate[];
  source: Pending['source'];
  url: string | null;
  category: Category | null;
  tags: string[];
};

/** Saca etiquetas y categorías del texto para usarlo como búsqueda. */
const cleanQuery = (text: string) =>
  text
    .replace(/#[\p{L}\p{N}_-]+/gu, '')
    .replace(new RegExp(`\\b(${Object.keys(CATEGORIES).join('|')})\\b`, 'gi'), '')
    .replace(/\s+/g, ' ')
    .trim();

/** Identifica el lugar a partir de un mensaje: link de Maps, de Instagram o nombre + ciudad. */
export async function identify(text: string, bias?: { lat: number; lng: number }, ciudad?: string | null): Promise<Identified> {
  const url = text.match(/https?:\/\/\S+/)?.[0] ?? null;
  const category = categoryFrom(text);
  const tags = tagsFrom(text);
  let details: Details | null = null;
  let source: Pending['source'] = 'texto';

  if (url && /(maps\.app\.goo\.gl|goo\.gl\/maps|google\.[a-z.]+\/maps|maps\.google\.)/i.test(url)) {
    source = 'maps';
    details = await fromMaps(url);
  } else if (url && /(share\.google|g\.co\/|goo\.gl\/|google\.[a-z.]+\/search)/i.test(url)) {
    // Links de "Compartir" de Google (share.google/...): llevan a Maps o a una búsqueda de Google
    source = 'maps';
    let full = await expandUrl(url);
    try {
      // Página de consentimiento de Google: el destino real viene en "continue"
      const cont = new URL(full).searchParams.get('continue');
      if (cont) full = cont;
    } catch {
      /* nada */
    }
    if (/google\.[a-z.]+\/maps|maps\.google\./i.test(full)) {
      details = await fromMaps(full);
    } else {
      let q: string | null = null;
      try {
        q = new URL(full).searchParams.get('q');
      } catch {
        /* nada */
      }
      const query = [q, cleanQuery(text.replace(url, ''))].filter(Boolean).join(' ').trim();
      if (query.length >= 3) {
        const id = await searchPlace(query);
        details = id ? await placeDetails(id) : null;
      }
    }
  } else if (url && /instagram\.com/i.test(url)) {
    source = 'instagram';
    // Link a un perfil (instagram.com/usuario) en vez de a una publicación
    const account = new URL(url).pathname.split('/').filter(Boolean);
    const username = account.length === 1 && !['p', 'reel', 'reels', 'tv', 'stories'].includes(account[0]) ? account[0] : null;
    const hint = text.replace(url, '').trim();
    const post = await instagramText(url);
    const found = await extractPlace(post, `${hint}${username ? `\nCuenta de Instagram: @${username}` : ''}`);
    if (found) {
      const id = await searchPlace([found.name, found.city].filter(Boolean).join(' '));
      if (id) details = await placeDetails(id);
    }
    if (!details) {
      const nota = cleanQuery(hint);
      // Si no escribió ciudad junto al link, uso la ciudad donde el grupo guarda más lugares
      const lugar = nota || ciudad || '';
      const conCiudad = (q: string) => [q, lugar].filter(Boolean).join(' ');
      const queries: string[] = [];
      if (username) {
        // de.lirio.cafe → "de lirio cafe"
        queries.push(conCiudad(username.replace(/[._]+/g, ' ').trim()));
        // clubmele → "Club Mele" (Instagram no deja leer el perfil desde el servidor)
        for (const n of await nameFromUsername(username)) queries.push(conCiudad(n));
      }
      // Publicación que no se pudo leer: usar lo que escribió junto al link (nombre y ciudad)
      if (nota.length >= 3) queries.push(nota);
      for (const q of Array.from(new Set(queries))) {
        const r = await resolve(q);
        if (r.details || r.candidates) return { details: r.details, candidates: r.candidates, source, url, category, tags };
      }
    }
  } else if (!url) {
    const query = cleanQuery(text);
    if (query.length >= 3) {
      const r = await resolve(query, bias);
      return { details: r.details, candidates: r.candidates, source, url, category, tags };
    }
  }
  return { details, source, url, category, tags };
}
