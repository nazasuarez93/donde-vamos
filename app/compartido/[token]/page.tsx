import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import Stars from '@/components/Stars';
import { CATEGORY_LABEL, type CategoryId } from '@/lib/types';
import Ilus, { LogoTexto } from '@/components/Ilus';
import ThumbPinPin from '@/components/ThumbPinPin';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Lugares compartidos · ¿Dónde vamos?', robots: { index: false } };

type SharedPlace = {
  id: string;
  name: string;
  category: CategoryId | null;
  address: string | null;
  city: string | null;
  lat: number | null;
  lng: number | null;
  photo_url: string | null;
  maps_url: string | null;
  status: 'pendiente' | 'fuimos';
  avg_rating: number | null;
};
type Shared = { title: string | null; places: SharedPlace[] } | null;

export default async function SharedPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc('get_shared_places', { p_token: token });
  const shared = data as Shared;

  if (!shared) {
    return (
      <main className="app">
        <div className="empty card" style={{ marginTop: 48 }}>
          <Ilus name="ventana" alt="" />
          <h1 style={{ fontSize: 22 }}>Este link ya no está disponible</h1>
          <p className="muted">Puede que lo hayan desactivado. Pedile uno nuevo a quien te lo mandó.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="app" style={{ paddingBottom: 40 }}>
      <header className="topbar">
        <span className="brand">
          <Ilus name="logo" alt="" />
          <span className="solo-carpinchos">¿Dónde vamos?</span>
          <LogoTexto className="solo-editorial sobre-lima" />
        </span>
      </header>
      <h1 style={{ fontSize: 28 }}>{shared.title}</h1>
      <p className="muted" style={{ marginTop: 4 }}>
        {shared.places.length} {shared.places.length === 1 ? 'lugar recomendado' : 'lugares recomendados'}
      </p>
      <ul className="lista" style={{ listStyle: 'none', padding: 0 }}>
        {shared.places.map((p) => {
          const maps =
            p.maps_url ??
            (p.lat && p.lng
              ? `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`
              : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([p.name, p.address, p.city].filter(Boolean).join(', '))}`);
          return (
            <li key={p.id} className="card place-card">
              {p.photo_url ? <img className="place-thumb" src={p.photo_url} alt="" /> : <ThumbPinPin fuimos={p.status === 'fuimos'} semilla={p.name.length} />}
              <div className="place-info">
                <h3>{p.name}</h3>
                <span className="muted">{[p.address, p.city].filter(Boolean).join(' · ') || 'Sin dirección'}</span>
                <div className="chips">
                  {p.category && <span className="chip chip-cat">{CATEGORY_LABEL[p.category]}</span>}
                  {p.avg_rating ? <Stars value={Number(p.avg_rating)} size={13} /> : null}
                </div>
                <a href={maps} target="_blank" rel="noreferrer" style={{ fontWeight: 700, fontSize: 14 }}>Ver en Maps</a>
              </div>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
