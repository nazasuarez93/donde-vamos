// Acceso a Google Places API (New). Solo se usa del lado del servidor: la clave nunca llega al navegador.
const BASE = 'https://places.googleapis.com/v1';

function key() {
  const k = process.env.GOOGLE_PLACES_API_KEY;
  if (!k) throw new Error('Falta GOOGLE_PLACES_API_KEY');
  return k;
}

export type PlaceCandidate = { googlePlaceId: string; name: string; address: string | null };

export type PlaceDetails = {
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

type AddressComponent = { longText: string; types: string[] };

const PRICE: Record<string, number> = {
  PRICE_LEVEL_FREE: 0,
  PRICE_LEVEL_INEXPENSIVE: 1,
  PRICE_LEVEL_MODERATE: 2,
  PRICE_LEVEL_EXPENSIVE: 3,
  PRICE_LEVEL_VERY_EXPENSIVE: 4,
};

/** Búsqueda por texto: pocos campos para que sea barata. */
export async function searchPlaces(query: string): Promise<PlaceCandidate[]> {
  const res = await fetch(`${BASE}/places:searchText`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': key(),
      'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress',
    },
    body: JSON.stringify({ textQuery: query, languageCode: 'es', regionCode: 'AR', pageSize: 5 }),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Places search ${res.status}: ${await res.text()}`);
  const data = (await res.json()) as { places?: { id: string; displayName?: { text: string }; formattedAddress?: string }[] };
  return (data.places ?? []).map((p) => ({
    googlePlaceId: p.id,
    name: p.displayName?.text ?? 'Sin nombre',
    address: p.formattedAddress ?? null,
  }));
}

/** Detalle completo de un lugar elegido. */
export async function getPlaceDetails(googlePlaceId: string): Promise<PlaceDetails> {
  const res = await fetch(`${BASE}/places/${encodeURIComponent(googlePlaceId)}?languageCode=es&regionCode=AR`, {
    headers: {
      'X-Goog-Api-Key': key(),
      'X-Goog-FieldMask': [
        'id',
        'displayName',
        'formattedAddress',
        'shortFormattedAddress',
        'addressComponents',
        'location',
        'googleMapsUri',
        'websiteUri',
        'nationalPhoneNumber',
        'priceLevel',
        'photos',
        'regularOpeningHours.weekdayDescriptions',
      ].join(','),
    },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Places details ${res.status}: ${await res.text()}`);
  const p = (await res.json()) as {
    id: string;
    displayName?: { text: string };
    formattedAddress?: string;
    shortFormattedAddress?: string;
    addressComponents?: AddressComponent[];
    location?: { latitude: number; longitude: number };
    googleMapsUri?: string;
    websiteUri?: string;
    nationalPhoneNumber?: string;
    priceLevel?: string;
    photos?: { name: string }[];
    regularOpeningHours?: { weekdayDescriptions?: string[] };
  };

  const comp = (type: string) => p.addressComponents?.find((c) => c.types.includes(type))?.longText ?? null;
  const city = comp('locality') ?? comp('administrative_area_level_2') ?? comp('administrative_area_level_1');
  const street = [comp('route'), comp('street_number')].filter(Boolean).join(' ') || null;

  let photo_url: string | null = null;
  const photoName = p.photos?.[0]?.name;
  if (photoName) {
    const ph = await fetch(`${BASE}/${photoName}/media?maxWidthPx=900&skipHttpRedirect=true&key=${key()}`, { cache: 'no-store' });
    if (ph.ok) photo_url = ((await ph.json()) as { photoUri?: string }).photoUri ?? null;
  }

  return {
    google_place_id: p.id,
    name: p.displayName?.text ?? 'Sin nombre',
    address: street ?? p.shortFormattedAddress ?? p.formattedAddress ?? null,
    city,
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
