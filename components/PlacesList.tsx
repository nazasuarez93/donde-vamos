'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Stars from './Stars';
import { BOT_URL } from '@/lib/bot';
import {
  CATEGORY_LABEL,
  CATEGORY_ORDER,
  SOURCE_LABEL,
  type CategoryId,
  type Place,
  type PlaceRating,
  type Profile,
} from '@/lib/types';
import Ilus from '@/components/Ilus';
import { pinpin } from '@/components/PinPinReaccion';

type Props = {
  places: Place[];
  ratings: PlaceRating[];
  profiles: Profile[];
  meId: string;
  tags: { id: string; name: string }[];
  placeTags: { place_id: string; tag_id: string }[];
};
type StatusFilter = 'todos' | 'pendiente' | 'fuimos';
type Sort = 'recientes' | 'puntaje';

export default function PlacesList({ places, ratings, profiles, meId, tags, placeTags }: Props) {
  const router = useRouter();
  const [cat, setCat] = useState<CategoryId | 'todas'>('todas');
  const [status, setStatus] = useState<StatusFilter>('todos');
  const [city, setCity] = useState('todas');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<Sort>('recientes');
  const [tag, setTag] = useState('todas');

  const tagName = useMemo(() => new Map(tags.map((t) => [t.id, t.name])), [tags]);
  const tagsByPlace = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const pt of placeTags) m.set(pt.place_id, [...(m.get(pt.place_id) ?? []), pt.tag_id]);
    return m;
  }, [placeTags]);

  const ratingBy = useMemo(() => new Map(ratings.map((r) => [r.place_id, r])), [ratings]);
  const nameBy = useMemo(
    () => new Map(profiles.map((p) => [p.id, p.id === meId ? 'vos' : p.display_name ?? 'alguien del grupo'])),
    [profiles, meId],
  );
  const cities = useMemo(
    () => Array.from(new Set(places.map((p) => p.city).filter(Boolean) as string[])).sort((a, b) => a.localeCompare(b, 'es')),
    [places],
  );
  const counts = useMemo(() => {
    const c: Record<string, number> = { todas: places.length };
    for (const p of places) if (p.category_id) c[p.category_id] = (c[p.category_id] ?? 0) + 1;
    return c;
  }, [places]);

  const filtered = useMemo(() => {
    const text = q.trim().toLowerCase();
    const list = places.filter(
      (p) =>
        (cat === 'todas' || p.category_id === cat) &&
        (status === 'todos' || p.status === status) &&
        (city === 'todas' || p.city === city) &&
        (tag === 'todas' || (tagsByPlace.get(p.id) ?? []).includes(tag)) &&
        (!text || `${p.name} ${p.address ?? ''} ${p.city ?? ''}`.toLowerCase().includes(text)),
    );
    if (sort === 'puntaje') {
      list.sort((a, b) => (ratingBy.get(b.id)?.avg_rating ?? 0) - (ratingBy.get(a.id)?.avg_rating ?? 0));
    }
    return list;
  }, [places, cat, status, city, q, sort, ratingBy, tag, tagsByPlace]);

  function sorprendeme() {
    const pendientes = filtered.filter((p) => p.status === 'pendiente');
    if (!pendientes.length) return;
    const elegido = pendientes[Math.floor(Math.random() * pendientes.length)];
    const fresco = document.documentElement.dataset.estilo !== 'carpinchos';
    if (fresco) {
      pinpin('sorpresa', 'Mmm… dejame elegir');
      setTimeout(() => router.push(`/lugares/${elegido.id}?sorpresa=1`), 900);
    } else router.push(`/lugares/${elegido.id}?sorpresa=1`);
  }

  if (!places.length) {
    return (
      <div className="empty card" style={{ marginTop: 12 }}>
        <Ilus name="ventana" alt="" />
        <h2 style={{ fontSize: 22 }}>Todavía no guardaron lugares</h2>
        <p className="muted">
          Mandale al <a href={BOT_URL} target="_blank" rel="noopener noreferrer">bot de Telegram</a> un link de Maps o de Instagram, o
          agregá el primero a mano.
        </p>
        <Link href="/lugares/nuevo" className="btn btn-primario">Agregar un lugar</Link>
      </div>
    );
  }

  return (
    <>
      <div className="tabs" role="group" aria-label="Categoría">
        <button type="button" className="tab" aria-pressed={cat === 'todas'} onClick={() => setCat('todas')}>
          Todas · {counts.todas}
        </button>
        {CATEGORY_ORDER.map((c) => (
          <button key={c} type="button" className="tab" aria-pressed={cat === c} onClick={() => setCat(c)}>
            {CATEGORY_LABEL[c]} · {counts[c] ?? 0}
          </button>
        ))}
      </div>

      <div className="row" style={{ marginTop: 12 }}>
        <label className="sr-only" htmlFor="buscar">Buscar</label>
        <input id="buscar" className="input" placeholder="Buscar por nombre o barrio" value={q} onChange={(e) => setQ(e.target.value)} style={{ flex: '1 1 180px' }} />
      </div>
      <div className="filtros">
        <label className="sr-only" htmlFor="estado">Estado</label>
        <select id="estado" className="select" value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)} style={{ flex: 1 }}>
          <option value="todos">Todos</option>
          <option value="pendiente">Pendientes</option>
          <option value="fuimos">Fuimos</option>
        </select>
        <label className="sr-only" htmlFor="ciudad">Ciudad</label>
        <select id="ciudad" className="select" value={city} onChange={(e) => setCity(e.target.value)} style={{ flex: 1 }}>
          <option value="todas">Ciudades</option>
          {cities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <label className="sr-only" htmlFor="orden">Ordenar</label>
        <select id="orden" className="select" value={sort} onChange={(e) => setSort(e.target.value as Sort)} style={{ flex: 1 }}>
          <option value="recientes">Recientes</option>
          <option value="puntaje">Puntaje</option>
        </select>
        {tags.length > 0 && (
          <>
            <label className="sr-only" htmlFor="etiqueta">Etiqueta</label>
            <select id="etiqueta" className="select" value={tag} onChange={(e) => setTag(e.target.value)} style={{ flex: 1 }}>
              <option value="todas">Etiquetas</option>
              {tags.map((t) => (
                <option key={t.id} value={t.id}>#{t.name}</option>
              ))}
            </select>
          </>
        )}
      </div>
      <div className="row" style={{ marginTop: 12, justifyContent: 'center' }}>
        <button type="button" className="btn" onClick={sorprendeme} disabled={!filtered.some((p) => p.status === 'pendiente')}>
          <Ilus name="patita" alt="" style={{ width: 28, height: 28 }} />
          Sorprendeme
        </button>
      </div>

      {filtered.length === 0 ? (
        <p className="muted" style={{ textAlign: 'center', marginTop: 24 }}>No hay lugares con estos filtros.</p>
      ) : (
        <ul className="lista" style={{ listStyle: 'none', padding: 0 }}>
          {filtered.map((p) => {
            const r = ratingBy.get(p.id);
            return (
              <li key={p.id}>
                <Link href={`/lugares/${p.id}`} className="card place-card">
                  {p.photo_url ? (
                    <img className="place-thumb" src={p.photo_url} alt="" />
                  ) : (
                    <div className="place-thumb" style={{ background: p.status === 'fuimos' ? 'var(--lila)' : 'var(--rosa)' }} />
                  )}
                  <div className="place-info">
                    <h3>{p.name}</h3>
                    <span className="muted">{[p.address, p.city].filter(Boolean).join(' · ') || 'Sin dirección'}</span>
                    <div className="chips">
                      {p.category_id && <span className="chip chip-cat">{CATEGORY_LABEL[p.category_id]}</span>}
                      <span className={`chip ${p.status === 'fuimos' ? 'chip-fuimos' : 'chip-pendiente'}`}>
                        {p.status === 'fuimos' ? '¡Fuimos!' : 'Pendiente'}
                      </span>
                      {p.source === 'instagram' && <span className="chip chip-instagram">Instagram</span>}
                      {(tagsByPlace.get(p.id) ?? []).slice(0, 2).map((tid) => (
                        <span key={tid} className="chip">#{tagName.get(tid)}</span>
                      ))}
                    </div>
                    <span className="muted" style={{ fontSize: 12 }}>
                      {r?.avg_rating ? <Stars value={Number(r.avg_rating)} size={13} /> : null} Lo agregó{' '}
                      {p.added_by ? nameBy.get(p.added_by) ?? 'alguien' : 'el bot'} · {SOURCE_LABEL[p.source]}
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
