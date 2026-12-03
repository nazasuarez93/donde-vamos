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
import Icono from '@/components/Icono';
import { pinpin } from '@/components/PinPinReaccion';
import ThumbPinPin from './ThumbPinPin';

type Props = {
  places: Place[];
  ratings: PlaceRating[];
  profiles: Profile[];
  meId: string;
  tags: { id: string; name: string }[];
  placeTags: { place_id: string; tag_id: string }[];
};
type StatusFilter = 'todos' | 'pendiente' | 'fuimos';
type Sort = 'recientes' | 'puntaje' | 'nombre';
const CAT_ICONO: Record<CategoryId | 'todas', string> = { todas: 'brujula', desayuno: 'cafe', almuerzo: 'cubiertos', merienda: 'sol', cena: 'luna', evento: 'entrada' };

export default function PlacesList({ places, ratings, profiles, meId, tags, placeTags }: Props) {
  const router = useRouter();
  const [cat, setCat] = useState<CategoryId | 'todas'>('todas');
  const [status, setStatus] = useState<StatusFilter>('todos');
  const [city, setCity] = useState('todas');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<Sort>('recientes');
  const [tag, setTag] = useState('todas');
  const [hojaAbierta, setHojaAbierta] = useState(false);
  const activos = (status !== 'todos' ? 1 : 0) + (city !== 'todas' ? 1 : 0) + (sort !== 'recientes' ? 1 : 0) + (tag !== 'todas' ? 1 : 0);
  function limpiar() {
    setStatus('todos');
    setCity('todas');
    setSort('recientes');
    setTag('todas');
  }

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
    if (sort === 'nombre') list.sort((a, b) => a.name.localeCompare(b.name, 'es'));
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
      {/* Categorías como íconos */}
      <div className="cat-iconos" role="group" aria-label="Categoría">
        {(['todas', ...CATEGORY_ORDER] as (CategoryId | 'todas')[]).map((c) => (
          <button key={c} type="button" className="cat-icono" aria-pressed={cat === c} onClick={() => setCat(c)}>
            <span className="cat-icono-circ">
              <Icono name={CAT_ICONO[c]} size={22} />
              {c !== 'todas' && (counts[c] ?? 0) > 0 && <span className="cat-icono-n">{counts[c]}</span>}
            </span>
            <span className="cat-icono-txt">{c === 'todas' ? 'Todo' : CATEGORY_LABEL[c]}</span>
          </button>
        ))}
      </div>

      {/* Buscador, Sorprendeme y Filtros */}
      <div className="busca-fila">
        <label className="busca-input">
          <Icono name="buscar" size={17} />
          <span className="sr-only">Buscar</span>
          <input placeholder="Buscar lugares o barrios" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <button type="button" className="busca-btn busca-azar" aria-label="Sorprendeme" title="Sorprendeme" onClick={sorprendeme} disabled={!filtered.some((p) => p.status === 'pendiente')}>
          <Icono name="azar" size={19} />
        </button>
        <button type="button" className="busca-btn" aria-label={`Filtros${activos ? ` (${activos} activos)` : ''}`} aria-expanded={hojaAbierta} onClick={() => setHojaAbierta(true)}>
          <Icono name="filtro" size={19} />
          {activos > 0 && <span className="busca-badge">{activos}</span>}
        </button>
      </div>

      {hojaAbierta && (
        <div className="hoja-fondo" onClick={() => setHojaAbierta(false)}>
          <div className="hoja" role="dialog" aria-modal="true" aria-label="Filtros" onClick={(e) => e.stopPropagation()}>
            <div className="hoja-cabeza">
              <h2 style={{ fontSize: 20, margin: 0 }}>Filtros</h2>
              <button type="button" className="hoja-limpiar" onClick={limpiar} disabled={!activos}>Limpiar</button>
            </div>
            <h3 className="hoja-titulo">Estado</h3>
            <div className="tema" role="group" aria-label="Estado">
              {(['todos', 'pendiente', 'fuimos'] as StatusFilter[]).map((s) => (
                <button key={s} type="button" className="tab" aria-pressed={status === s} onClick={() => setStatus(s)}>
                  {s === 'todos' ? 'Todos' : s === 'pendiente' ? 'Pendientes' : 'Fuimos'}
                </button>
              ))}
            </div>
            {cities.length > 1 && (
              <>
                <h3 className="hoja-titulo">Ciudad</h3>
                <div className="hoja-pills">
                  {['todas', ...cities].map((c) => (
                    <button key={c} type="button" className="hoja-pill" aria-pressed={city === c} onClick={() => setCity(c)}>
                      {c === 'todas' ? 'Todas' : c}
                    </button>
                  ))}
                </div>
              </>
            )}
            <h3 className="hoja-titulo">Ordenar</h3>
            <div className="hoja-pills">
              {(['recientes', 'puntaje', 'nombre'] as Sort[]).map((o) => (
                <button key={o} type="button" className="hoja-pill" aria-pressed={sort === o} onClick={() => setSort(o)}>
                  {o === 'recientes' ? 'Recientes' : o === 'puntaje' ? 'Mejor puntaje' : 'A-Z'}
                </button>
              ))}
            </div>
            {tags.length > 0 && (
              <>
                <h3 className="hoja-titulo">Etiquetas</h3>
                <div className="hoja-pills">
                  <button type="button" className="hoja-pill" aria-pressed={tag === 'todas'} onClick={() => setTag('todas')}>Todas</button>
                  {tags.map((t) => (
                    <button key={t.id} type="button" className="hoja-pill" aria-pressed={tag === t.id} onClick={() => setTag(t.id)}>
                      #{t.name}
                    </button>
                  ))}
                </div>
              </>
            )}
            <button type="button" className="btn btn-primario btn-bloque" style={{ marginTop: 18 }} onClick={() => setHojaAbierta(false)}>
              Ver {filtered.length} {filtered.length === 1 ? 'lugar' : 'lugares'}
            </button>
          </div>
        </div>
      )}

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
                    <ThumbPinPin fuimos={p.status === 'fuimos'} semilla={p.name.length} style={{ background: p.status === 'fuimos' ? 'var(--lila)' : 'var(--rosa)' }} />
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
