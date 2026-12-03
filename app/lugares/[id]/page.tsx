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
import TagEditor from '@/components/TagEditor';
import AddToCollection from '@/components/AddToCollection';
import { CATEGORY_LABEL, SOURCE_LABEL, type Place, type Profile, type Review } from '@/lib/types';
import Ilus from '@/components/Ilus';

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

  const [
    { data: place },
    { data: reviews },
    { data: profiles },
    { data: placeTags },
    { data: allTags },
    { data: collections },
    { data: placeCollections },
  ] = await Promise.all([
    supabase.from('places').select('*').eq('id', id).maybeSingle<Place>(),
    supabase.from('reviews').select('*').eq('place_id', id),
    supabase.from('profiles').select('id, display_name, avatar_url, is_member'),
    supabase.from('place_tags').select('tag_id').eq('place_id', id),
    supabase.from('tags').select('id, name').order('name'),
    supabase.from('collections').select('id, name').order('created_at', { ascending: false }),
    supabase.from('collection_places').select('collection_id').eq('place_id', id),
  ]);
  if (!place) notFound();
  const tagList = (allTags ?? []) as { id: string; name: string }[];
  const myTagIds = new Set((placeTags ?? []).map((t) => t.tag_id as string));
  const tagsOfPlace = tagList.filter((t) => myTagIds.has(t.id));

  const people = (profiles ?? []) as Profile[];
  const nameOf = (uid: string | null) =>
    uid === user.id ? 'vos' : people.find((p) => p.id === uid)?.display_name ?? 'alguien del grupo';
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
          <Ilus name="saludo" alt="" style={{ width: 64 }} accion="baila" dice={['¡sorpresa!', '¡a este!']} />
          <p style={{ margin: 0, fontWeight: 700 }}>¡Sorpresa! Hoy les toca este lugar.</p>
        </div>
      )}

      {place.photo_url ? (
        <img className="hero-photo" src={place.photo_url} alt={`Foto de ${place.name}`} />
      ) : (
        <div className="hero-photo" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <Ilus
            name="pareja"
            alt=""
            style={{ width: 140, marginBottom: 12 }}
            accion={place.category_id === 'evento' ? 'baila' : 'come'}
            dice={
              place.status === 'fuimos'
                ? place.category_id === 'evento' ? ['♪ ♫', '¡qué noche!'] : ['ñam ñam', '¡qué rico estuvo!']
                : place.category_id === 'evento' ? ['♪', '¡vamos!']
                : place.category_id === 'desayuno' ? ['¿un café?', '¡medialunas!']
                : place.category_id === 'merienda' ? ['ñam ñam', '¿merendamos?']
                : ['ñam ñam', '¡tengo hambre!']
            }
          />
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
          {place.price_level ? <span className="chip">{'$'.repeat(place.price_level)}</span> : null}
        </div>
        <div className="row">
          <a className="btn btn-chico" href={mapsLink} target="_blank" rel="noreferrer">Ver en Maps</a>
          {place.website && <a className="btn btn-chico btn-suave" href={place.website} target="_blank" rel="noreferrer">Web</a>}
          {place.phone && <a className="btn btn-chico btn-suave" href={`tel:${place.phone}`}>Llamar</a>}
        </div>
      </section>

      {place.opening_hours && place.opening_hours.length > 0 && (
        <details className="section card" style={{ padding: 16 }}>
          <summary style={{ fontWeight: 700, cursor: 'pointer', minHeight: 32 }}>Horarios</summary>
          <ul style={{ margin: '8px 0 0', paddingLeft: 18, lineHeight: 1.6 }}>
            {place.opening_hours.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </details>
      )}

      <section className="section card plan-cta">
        <div>
          <h2 style={{ fontSize: 18 }}>¿Lo armamos?</h2>
          <p className="muted" style={{ margin: 0 }}>Elegí un día y avisale al grupo.</p>
        </div>
        <Link href={`/calendario/nuevo?lugar=${place.id}`} className="btn btn-primario btn-chico">Armar plan</Link>
      </section>

      <section className="section card" style={{ padding: 16 }}>
        <h2 style={{ fontSize: 20 }}>¿Ya fueron?</h2>
        <StatusToggle placeId={place.id} status={place.status} visitedOn={place.visited_on} />
      </section>

      <section className="section card" style={{ padding: 16 }}>
        <h2 style={{ fontSize: 20 }}>Etiquetas</h2>
        <TagEditor placeId={place.id} userId={user.id} tags={tagsOfPlace} allTags={tagList} />
      </section>

      <section className="section card" style={{ padding: 16 }}>
        <h2 style={{ fontSize: 20 }}>Colecciones</h2>
        <AddToCollection
          placeId={place.id}
          collections={(collections ?? []) as { id: string; name: string }[]}
          inCollections={(placeCollections ?? []).map((c) => c.collection_id as string)}
        />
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
