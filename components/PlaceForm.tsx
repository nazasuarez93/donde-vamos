'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { pinpin } from '@/components/PinPinReaccion';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { CATEGORY_LABEL, CATEGORY_ORDER, type CategoryId, type Place, type PlaceSource } from '@/lib/types';

type Props = { userId: string; place?: Place };
type Candidate = { googlePlaceId: string; name: string; address: string | null };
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

function guessSource(url: string): PlaceSource {
  if (/instagram\.com/i.test(url)) return 'instagram';
  if (/(maps\.app\.goo\.gl|google\.[a-z.]+\/maps|goo\.gl\/maps)/i.test(url)) return 'maps';
  return 'manual';
}

export default function PlaceForm({ userId, place }: Props) {
  const router = useRouter();
  const [name, setName] = useState(place?.name ?? '');
  const [category, setCategory] = useState<CategoryId | ''>(place?.category_id ?? '');
  const [address, setAddress] = useState(place?.address ?? '');
  const [city, setCity] = useState(place?.city ?? '');
  const [country, setCountry] = useState(place?.country ?? 'Argentina');
  const [link, setLink] = useState(place?.source_url ?? '');
  const [website, setWebsite] = useState(place?.website ?? '');
  const [phone, setPhone] = useState(place?.phone ?? '');
  const [photo, setPhoto] = useState(place?.photo_url ?? '');
  const [google, setGoogle] = useState<Partial<Details> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dupId, setDupId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Búsqueda en Google
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Candidate[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchMsg, setSearchMsg] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    const text = q.trim();
    if (text.length < 3) {
      setResults([]);
      setSearchMsg(null);
      return;
    }
    timer.current = setTimeout(async () => {
      setSearching(true);
      setSearchMsg(null);
      try {
        const res = await fetch(`/api/places/search?q=${encodeURIComponent(text)}`);
        const data = await res.json();
        if (data.error === 'sin_clave') setSearchMsg('La búsqueda con Google todavía no está configurada. Cargalo a mano.');
        else if (!res.ok) setSearchMsg('Google no respondió. Probá de nuevo o cargalo a mano.');
        else {
          setResults(data.results ?? []);
          if (!data.results?.length) setSearchMsg('No encontramos nada. Probá con nombre y ciudad.');
        }
      } catch {
        setSearchMsg('No se pudo buscar. Probá de nuevo.');
      }
      setSearching(false);
    }, 450);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [q]);

  async function pick(c: Candidate) {
    setSearching(true);
    setSearchMsg(null);
    try {
      const res = await fetch(`/api/places/details?id=${encodeURIComponent(c.googlePlaceId)}`);
      const data = await res.json();
      if (!res.ok || !data.place) throw new Error();
      const d = data.place as Details;
      setGoogle(d);
      setName(d.name);
      setAddress(d.address ?? '');
      setCity(d.city ?? '');
      setCountry(d.country ?? '');
      setWebsite(d.website ?? '');
      setPhone(d.phone ?? '');
      setPhoto(d.photo_url ?? '');
      setResults([]);
      setQ('');
    } catch {
      setSearchMsg('No se pudieron traer los datos de ese lugar.');
    }
    setSearching(false);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!category) {
      setError('Elegí una categoría para poder guardarlo.');
      document.getElementById('campo-categoria')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setSaving(true);
    setError(null);
    setDupId(null);
    const url = link.trim();
    const isMaps = url && guessSource(url) === 'maps';
    const values: Record<string, unknown> = {
      name: name.trim(),
      category_id: category,
      address: address.trim() || null,
      city: city.trim() || null,
      country: country.trim() || null,
      website: website.trim() || null,
      phone: phone.trim() || null,
      photo_url: photo.trim() || null,
      source_url: url && !isMaps ? url : place?.source_url ?? null,
      maps_url: google?.maps_url ?? (isMaps ? url : place?.maps_url ?? null),
    };
    if (google) {
      Object.assign(values, {
        google_place_id: google.google_place_id,
        lat: google.lat,
        lng: google.lng,
        price_level: google.price_level,
        opening_hours: google.opening_hours,
      });
    }
    const supabase = createClient();
    const source: PlaceSource = url ? guessSource(url) : google ? 'maps' : 'manual';
    const res = place
      ? await supabase.from('places').update(values).eq('id', place.id).select('id').single()
      : await supabase.from('places').insert({ ...values, source, added_by: userId }).select('id').single();
    setSaving(false);
    if (res.error || !res.data) {
      if (res.error?.code === '23505' && google?.google_place_id) {
        const { data: existing } = await supabase.from('places').select('id').eq('google_place_id', google.google_place_id).maybeSingle();
        setDupId(existing?.id ?? null);
        setError('Ese lugar ya estaba guardado.');
      } else setError('No se pudo guardar. Revisá los datos y probá de nuevo.');
      return;
    }
    if (!place) pinpin('pinneado', '¡Lugar pinneado!');
    router.replace(`/lugares/${res.data.id}`);
    router.refresh();
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <div className="field" style={{ position: 'relative' }}>
        <label htmlFor="buscar-google">{place ? 'Completar datos con Google' : 'Buscar el lugar en Google'}</label>
        <input
          id="buscar-google"
          className="input"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Nombre y ciudad, ej: Manolo Mar del Plata"
          autoComplete="off"
        />
        {searching && <span className="muted">Buscando…</span>}
        {searchMsg && <span className="muted">{searchMsg}</span>}
        {results.length > 0 && (
          <ul className="card" style={{ listStyle: 'none', margin: '4px 0 0', padding: 6 }}>
            {results.map((r) => (
              <li key={r.googlePlaceId}>
                <button
                  type="button"
                  onClick={() => pick(r)}
                  style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', padding: '10px 12px', borderRadius: 14, cursor: 'pointer', fontFamily: 'inherit', color: 'inherit', minHeight: 44 }}
                >
                  <strong style={{ display: 'block' }}>{r.name}</strong>
                  <span className="muted">{r.address}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {google && (
          <span className="chip chip-fuimos" style={{ alignSelf: 'flex-start', marginTop: 4 }}>
            Datos de Google cargados{google.lat ? ' · con ubicación en el mapa' : ''}
          </span>
        )}
      </div>

      <label className="field">
        Nombre del lugar *
        <input className="input" required value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <fieldset id="campo-categoria" className="campo-cat" data-falta={error && !category ? '' : undefined} style={{ border: 'none', padding: 0, margin: 0 }}>
        <legend className="field" style={{ marginBottom: 6 }}>Categoría *</legend>
        <div className="chips" style={{ gap: 8 }}>
          {CATEGORY_ORDER.map((c) => (
            <button key={c} type="button" className="tab" aria-pressed={category === c} onClick={() => setCategory(c)} style={{ border: '2px solid var(--borde)', background: category === c ? 'var(--lila)' : 'var(--superficie)' }}>
              {CATEGORY_LABEL[c]}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="field">
        Link de la publicación (Instagram u otro)
        <input className="input" type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…" />
      </label>
      <label className="field">
        Dirección
        <input className="input" value={address} onChange={(e) => setAddress(e.target.value)} autoComplete="street-address" />
      </label>
      <div className="row">
        <label className="field" style={{ flex: '1 1 160px' }}>
          Ciudad
          <input className="input" value={city} onChange={(e) => setCity(e.target.value)} />
        </label>
        <label className="field" style={{ flex: '1 1 140px' }}>
          País
          <input className="input" value={country} onChange={(e) => setCountry(e.target.value)} />
        </label>
      </div>
      <details>
        <summary className="desplegable">Más datos (opcional)</summary>
        <div className="form" style={{ marginTop: 8 }}>
          <label className="field">
            Web
            <input className="input" type="url" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </label>
          <label className="field">
            Teléfono
            <input className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>
          <label className="field">
            Link a una foto
            <input className="input" type="url" value={photo} onChange={(e) => setPhoto(e.target.value)} />
          </label>
        </div>
      </details>
      {error && (
        <p className="error" role="alert">
          {error} {dupId && <Link href={`/lugares/${dupId}`}>Ver el lugar</Link>}
        </p>
      )}
      <button className="btn btn-primario btn-bloque" disabled={saving}>
        {saving ? 'Guardando…' : place ? 'Guardar cambios' : 'Guardar lugar'}
      </button>
    </form>
  );
}
