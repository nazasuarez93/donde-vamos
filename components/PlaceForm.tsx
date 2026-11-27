'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { CATEGORY_LABEL, CATEGORY_ORDER, type CategoryId, type Place, type PlaceSource } from '@/lib/types';

type Props = { userId: string; place?: Place };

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
  const [link, setLink] = useState(place?.source_url ?? place?.maps_url ?? '');
  const [website, setWebsite] = useState(place?.website ?? '');
  const [phone, setPhone] = useState(place?.phone ?? '');
  const [photo, setPhoto] = useState(place?.photo_url ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!category) {
      setError('Elegí una categoría.');
      return;
    }
    setSaving(true);
    setError(null);
    const url = link.trim();
    const source = place?.source ?? (url ? guessSource(url) : 'manual');
    const values = {
      name: name.trim(),
      category_id: category,
      address: address.trim() || null,
      city: city.trim() || null,
      country: country.trim() || null,
      website: website.trim() || null,
      phone: phone.trim() || null,
      photo_url: photo.trim() || null,
      maps_url: url && guessSource(url) === 'maps' ? url : place?.maps_url ?? null,
      source_url: url && guessSource(url) !== 'maps' ? url : place?.source_url ?? null,
    };
    const supabase = createClient();
    const res = place
      ? await supabase.from('places').update(values).eq('id', place.id).select('id').single()
      : await supabase.from('places').insert({ ...values, source, added_by: userId }).select('id').single();
    setSaving(false);
    if (res.error || !res.data) {
      setError('No se pudo guardar. Revisá los datos y probá de nuevo.');
      return;
    }
    router.replace(`/lugares/${res.data.id}`);
    router.refresh();
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <label className="field">
        Nombre del lugar *
        <input className="input" required value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
        <legend className="field" style={{ marginBottom: 6 }}>Categoría *</legend>
        <div className="chips" style={{ gap: 8 }}>
          {CATEGORY_ORDER.map((c) => (
            <button key={c} type="button" className="tab" aria-pressed={category === c} onClick={() => setCategory(c)} style={{ border: '2px solid var(--borde)', background: category === c ? 'var(--lila)' : '#fff' }}>
              {CATEGORY_LABEL[c]}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="field">
        Link de Maps o Instagram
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
        <summary style={{ fontWeight: 700, cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center' }}>Más datos (opcional)</summary>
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
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn btn-primario btn-bloque" disabled={saving}>
        {saving ? 'Guardando…' : place ? 'Guardar cambios' : 'Guardar lugar'}
      </button>
    </form>
  );
}
