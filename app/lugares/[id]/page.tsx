import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSession } from '@/lib/session';
import NotMember from '@/components/NotMember';
import Topbar from '@/components/Topbar';
import BottomNav from '@/components/BottomNav';
import Stars from '@/components/Stars';
import StatusToggle from '@/components/StatusToggle';
import ReviewForm from '@/components/ReviewForm';
import DeletePlace from '@/components/DeletePlace';
import { CATEGORY_LABEL, SOURCE_LABEL, type Place, type Profile, type Review } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function PlacePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ sorpresa?: string }>;
}) {
  const { id } = await params;
  const { sorpresa } = await searchParams;
  const { supabase, user, isMember } = await getSession();
  if (!isMember) return <NotMember email={user.email} />;

  const [{ data: place }, { data: reviews }, { data: profiles }] = await Promise.all([
    supabase.from('places').select('*').eq('id', id).maybeSingle<Place>(),
    supabase.from('reviews').select('*').eq('place_id', id),
    supabase.from('profiles').select('id, display_name, whatsapp_phone, avatar_url, is_member'),
  ]);
  if (!place) notFound();

  const people = (profiles ?? []) as Profile[];
  const nameOf = (uid: string | null) =>
    uid === user.id ? 'vos' : people.find((p) => p.id === uid)?.display_name ?? 'tu pareja';
  const all = (reviews ?? []) as Review[];
  const mine = all.find((r) => r.user_id === user.id) ?? null;
  const others = all.filter((r) => r.user_id !== user.id);
  const rated = all.filter((r) => r.rating);
  const avg = rated.length ? rated.reduce((s, r) => s + (r.rating ?? 0), 0) / rated.length : null;
  const mapsLink =
    place.maps_url ??
    (place.lat && place.lng
      ? `https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([place.name, place.address, place.city].filter(Boolean).join(', '))}`);

  return (
    <main className="app">
      <Topbar backHref="/" backLabel="Lugares" />

      {sorpresa && (
        <div className="card row" style={{ padding: 12, marginBottom: 12 }}>
          <img src="/img/saludo.png" alt="" style={{ width: 64 }} />
          <p style={{ margin: 0, fontWeight: 700 }}>¡Sorpresa! Hoy les toca este lugar.</p>
        </div>
      )}

      {place.photo_url ? (
        <img className="hero-photo" src={place.photo_url} alt={`Foto de ${place.name}`} />
      ) : (
        <div className="hero-photo" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <img src="/img/pareja.png" alt="" style={{ width: 140, marginBottom: 12 }} />
        </div>
      )}

      <section className="section">
        <div className="chips">
          {place.category_id && <span className="chip chip-cat">{CATEGORY_LABEL[place.category_id]}</span>}
          <span className={`chip ${place.status === 'fuimos' ? 'chip-fuimos' : 'chip-pendiente'}`}>
            {place.status === 'fuimos' ? '¡Fuimos!' : 'Pendiente'}
          </span>
        </div>
        <h1 style={{ fontSize: 30, lineHeight: 1.1 }}>{place.name}</h1>
        <p className="muted" style={{ margin: 0 }}>
          {[place.address, place.city, place.country].filter(Boolean).join(' · ') || 'Sin dirección cargada'}
        </p>
        <div className="row">
          {avg ? <Stars value={avg} size={20} /> : <span className="muted">Todavía sin puntaje</span>}
          {avg ? <span className="muted">{avg.toFixed(1)} de 5</span> : null}
        </div>
        <div className="row">
          <a className="btn btn-chico" href={mapsLink} target="_blank" rel="noreferrer">Ver en Maps</a>
          {place.website && <a className="btn btn-chico btn-suave" href={place.website} target="_blank" rel="noreferrer">Web</a>}
          {place.phone && <a className="btn btn-chico btn-suave" href={`tel:${place.phone}`}>Llamar</a>}
        </div>
      </section>

      <section className="section card" style={{ padding: 16 }}>
        <h2 style={{ fontSize: 20 }}>¿Ya fueron?</h2>
        <StatusToggle placeId={place.id} status={place.status} visitedOn={place.visited_on} />
      </section>

      <section className="section card" style={{ padding: 16 }}>
        <h2 style={{ fontSize: 20 }}>Tu opinión</h2>
        <ReviewForm placeId={place.id} userId={user.id} review={mine} />
      </section>

      {others.map((r) => (
        <section key={r.id} className="section card" style={{ padding: 16 }}>
          <h2 style={{ fontSize: 20 }}>Lo que opinó {nameOf(r.user_id)}</h2>
          {r.rating ? <Stars value={r.rating} size={20} /> : <span className="muted">Sin estrellas todavía</span>}
          {r.ordered && (
            <p style={{ margin: 0 }}>
              <strong>Qué pidió:</strong> {r.ordered}
            </p>
          )}
          {r.comment && <p style={{ margin: 0 }}>{r.comment}</p>}
        </section>
      ))}

      <section className="section">
        <p className="muted" style={{ margin: 0 }}>
          Lo agregó {place.added_by ? nameOf(place.added_by) : 'el bot'} · {SOURCE_LABEL[place.source]}
          {place.source_url && (
            <>
              {' · '}
              <a href={place.source_url} target="_blank" rel="noreferrer">ver publicación original</a>
            </>
          )}
        </p>
        <div className="row">
          <Link href={`/lugares/${place.id}/editar`} className="btn btn-chico btn-suave">Editar lugar</Link>
          <DeletePlace placeId={place.id} />
        </div>
      </section>

      <BottomNav active="inicio" />
    </main>
  );
}
