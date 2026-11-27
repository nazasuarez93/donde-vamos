'use client';

import dynamic from 'next/dynamic';
import type { MapPlace } from './MapView';

const MapView = dynamic(() => import('./MapView'), {
  ssr: false,
  loading: () => <p className="muted" style={{ textAlign: 'center', marginTop: 40 }}>Cargando el mapa…</p>,
});

export default function MapLoader({ places }: { places: MapPlace[] }) {
  return <MapView places={places} />;
}
