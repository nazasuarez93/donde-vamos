'use client';

import 'leaflet/dist/leaflet.css';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import L from 'leaflet';
import { renderToStaticMarkup } from 'react-dom/server';
import Pini from '@/components/Pini';
import Icono from '@/components/Icono';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { CATEGORY_LABEL, CATEGORY_ORDER, type CategoryId } from '@/lib/types';

export type MapPlace = {
  id: string;
  name: string;
  category_id: CategoryId | null;
  city: string | null;
  address: string | null;
  lat: number;
  lng: number;
  status: 'pendiente' | 'fuimos';
};

const COLOR: Record<CategoryId, string> = {
  desayuno: '#FFC0CB',
  almuerzo: '#D8BFD8',
  merienda: '#98FB98',
  cena: '#AF96CF',
  evento: '#D9A3A8',
};

const PIN_FRESCO = {
  come: renderToStaticMarkup(<Pini accion="come" dice={['ñam', '¡acá!']} style={{ width: 40 }} />),
  baila: renderToStaticMarkup(<Pini accion="baila" dice={['♪', '¡vamos!']} style={{ width: 40 }} />),
  fuimos: renderToStaticMarkup(<Pini estado="visited" style={{ width: 40 }} />),
};

function iconFresco(cat: CategoryId | null, fuimos: boolean, i = 0) {
  const tipo = fuimos ? 'fuimos' : cat === 'evento' ? 'baila' : 'come';
  return L.divIcon({
    className: 'pp-marcador',
    iconSize: [40, 44],
    iconAnchor: [20, 40],
    popupAnchor: [0, -38],
    html: `<span style="--pp-d:-${(i * 3.7) % 11}s;display:block">${PIN_FRESCO[tipo].replace(/--pp-d:[^;"]*;?/, '')}</span>`,
  });
}

function icon(cat: CategoryId | null, fuimos: boolean, i = 0) {
  if (typeof document !== 'undefined' && document.documentElement.dataset.estilo !== 'carpinchos') return iconFresco(cat, fuimos, i);
  const fill = cat ? COLOR[cat] : '#FFFFFF';
  return L.divIcon({
    className: '',
    iconSize: [30, 38],
    iconAnchor: [15, 36],
    popupAnchor: [0, -32],
    html: `<svg width="30" height="38" viewBox="0 0 30 38" aria-hidden="true"><path d="M15 37s13-12.5 13-22A13 13 0 0 0 2 15c0 9.5 13 22 13 22z" fill="${fill}" stroke="#523354" stroke-width="2"/><circle cx="15" cy="15" r="5" fill="${fuimos ? '#523354' : '#FFFFFF'}" stroke="#523354" stroke-width="1.5"/></svg>`,
  });
}

/** El Pin Pin del lugar abierto crece y brilla (estado "selected"). */
function marcar(el: HTMLElement | undefined, abierto: boolean) {
  const svg = el?.querySelector<SVGElement>('svg.pinpin');
  if (!svg) return;
  if (abierto) {
    svg.dataset.previo = svg.dataset.estado ?? 'idle';
    svg.dataset.estado = 'selected';
    el?.classList.add('pp-marcador-abierto');
  } else {
    svg.dataset.estado = svg.dataset.previo ?? 'idle';
    el?.classList.remove('pp-marcador-abierto');
  }
}

function FitBounds({ places }: { places: MapPlace[] }) {
  const map = useMap();
  const key = places.map((p) => p.id).join(',');
  useEffect(() => {
    if (!places.length) return;
    const b = L.latLngBounds(places.map((p) => [p.lat, p.lng] as [number, number]));
    map.fitBounds(b, { padding: [40, 40], maxZoom: 15 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, map]);
  return null;
}

export default function MapView({ places }: { places: MapPlace[] }) {
  const [cat, setCat] = useState<CategoryId | 'todas'>('todas');
  const [city, setCity] = useState('todas');
  const [estado, setEstado] = useState<'todos' | 'pendiente' | 'fuimos'>('todos');
  const [hoja, setHoja] = useState(false);
  const cities = useMemo(
    () => Array.from(new Set(places.map((p) => p.city).filter(Boolean) as string[])).sort((a, b) => a.localeCompare(b, 'es')),
    [places],
  );
  const visible = places.filter(
    (p) => (cat === 'todas' || p.category_id === cat) && (city === 'todas' || p.city === city) && (estado === 'todos' || p.status === estado),
  );
  const center: [number, number] = visible.length ? [visible[0].lat, visible[0].lng] : [-38.0055, -57.5426];
  const activos = (cat !== 'todas' ? 1 : 0) + (city !== 'todas' ? 1 : 0);

  return (
    <>
      <div className="mapa-filtros">
        <div className="mapa-estado" role="group" aria-label="Estado">
          {(['todos', 'pendiente', 'fuimos'] as const).map((e) => (
            <button key={e} type="button" aria-pressed={estado === e} onClick={() => setEstado(e)}>
              {e === 'todos' ? 'Todos' : e === 'pendiente' ? 'Por ir' : 'Fuimos'}
            </button>
          ))}
        </div>
        <button type="button" className="mapa-filtros-btn" aria-expanded={hoja} aria-label={`Filtros${activos ? ` (${activos} activos)` : ''}`} onClick={() => setHoja(true)}>
          <Icono name="filtro" size={17} />
          Filtros
          {activos > 0 && <span className="busca-badge">{activos}</span>}
        </button>
      </div>
      <div className="mapa-leyenda solo-editorial" aria-hidden="true">
        <span><i data-tipo="ir" />Por ir</span>
        <span><i data-tipo="fuimos" />Ya fuimos</span>
        <span className="mapa-cuenta">{visible.length} {visible.length === 1 ? 'lugar' : 'lugares'}</span>
      </div>

      {hoja && (
        <div className="hoja-fondo" onClick={() => setHoja(false)}>
          <div className="hoja" role="dialog" aria-modal="true" aria-label="Filtros del mapa" onClick={(e) => e.stopPropagation()}>
            <div className="hoja-cabeza">
              <h2 style={{ fontSize: 20, margin: 0 }}>Filtros</h2>
              <button type="button" className="hoja-limpiar" disabled={!activos} onClick={() => { setCat('todas'); setCity('todas'); }}>Limpiar</button>
            </div>
            <h3 className="hoja-titulo">Categoría</h3>
            <div className="hoja-pills">
              <button type="button" className="hoja-pill" aria-pressed={cat === 'todas'} onClick={() => setCat('todas')}>Todas</button>
              {CATEGORY_ORDER.map((c) => (
                <button key={c} type="button" className="hoja-pill" aria-pressed={cat === c} onClick={() => setCat(c)}>
                  {CATEGORY_LABEL[c]}
                </button>
              ))}
            </div>
            {cities.length > 1 && (
              <>
                <h3 className="hoja-titulo">Ciudad</h3>
                <div className="hoja-pills">
                  <button type="button" className="hoja-pill" aria-pressed={city === 'todas'} onClick={() => setCity('todas')}>Todas</button>
                  {cities.map((c) => (
                    <button key={c} type="button" className="hoja-pill" aria-pressed={city === c} onClick={() => setCity(c)}>{c}</button>
                  ))}
                </div>
              </>
            )}
            <button type="button" className="btn btn-primario btn-bloque" style={{ marginTop: 18 }} onClick={() => setHoja(false)}>
              Ver {visible.length} {visible.length === 1 ? 'lugar' : 'lugares'}
            </button>
          </div>
        </div>
      )}
      <div className="card" style={{ marginTop: 12, overflow: 'hidden', padding: 0, height: '62dvh', minHeight: 360 }}>
        <MapContainer center={center} zoom={13} style={{ height: '100%', width: '100%' }} scrollWheelZoom>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FitBounds places={visible} />
          {visible.map((p, i) => (
            <Marker
              key={p.id}
              position={[p.lat, p.lng]}
              icon={icon(p.category_id, p.status === 'fuimos', i)}
              eventHandlers={{
                popupopen: (e) => marcar(e.target.getElement(), true),
                popupclose: (e) => marcar(e.target.getElement(), false),
              }}
            >
              <Popup>
                <strong style={{ fontFamily: 'var(--font-texto)' }}>{p.name}</strong>
                <br />
                <span>{[p.category_id && CATEGORY_LABEL[p.category_id], p.status === 'fuimos' ? '¡Fuimos!' : 'Pendiente'].filter(Boolean).join(' · ')}</span>
                <br />
                <Link href={`/lugares/${p.id}`}>Ver ficha</Link>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
      <p className="muted" style={{ marginTop: 8 }}>
        <span className="solo-carpinchos">Pin con centro oscuro = ya fueron.</span>
        <span className="solo-editorial">Tocá un Pin Pin para ver el lugar.</span> {places.length === 0 ? 'Los lugares aparecen acá cuando se cargan con la búsqueda de Google.' : ''}
      </p>
    </>
  );
}
