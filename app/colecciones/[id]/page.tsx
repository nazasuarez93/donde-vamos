import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSession } from '@/lib/session';
import NotMember from '@/components/NotMember';
import Topbar from '@/components/Topbar';
import BottomNav from '@/components/BottomNav';
import ShareLink from '@/components/ShareLink';
import DeleteCollection from '@/components/DeleteCollection';
import { CATEGORY_LABEL, type Place } from '@/lib/types';
import ThumbPinPin from '@/components/ThumbPinPin';

export const dynamic = 'force-dynamic';

export default async function CollectionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user, isMember } = await getSession();
  if (!isMember) return <NotMember email={user.email} />;

  const [{ data: collection }, { data: items }, { data: links }] = await Promise.all([
    supabase.from('collections').select('id, name, destination, starts_on, ends_on').eq('id', id).maybeSingle(),
    supabase.from('collection_places').select('position, places(*)').eq('collection_id', id).order('position'),
    supabase.from('share_links').select('token, is_active, include_reviews').eq('collection_id', id).eq('kind', 'collection').order('created_at', { ascending: false }).limit(1),
  ]);
  if (!collection) notFound();
  const places = ((items ?? []) as unknown as { places: Place | null }[]).map((i) => i.places).filter(Boolean) as Place[];
  const link = links?.[0] ?? null;

  return (
    <main className="app">
      <Topbar backHref="/colecciones" backLabel="Colecciones" />
      <h1 style={{ fontSize: 28 }}>{collection.name}</h1>
      <p className="muted" style={{ marginTop: 4 }}>
        {[collection.destination, collection.starts_on && `del ${collection.starts_on.split('-').reverse().join('/')}`, collection.ends_on && `al ${collection.ends_on.split('-').reverse().join('/')}`]
          .filter(Boolean)
          .join(' ') || 'Sin destino ni fechas'}
      </p>

      <section className="section card" style={{ padding: 16 }}>
        <h2 style={{ fontSize: 20 }}>Compartir por link</h2>
        <ShareLink collectionId={collection.id} userId={user.id} link={link} />
      </section>

      <section className="section">
        <h2 style={{ fontSize: 20 }}>Lugares ({places.length})</h2>
        {places.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>Sumá lugares desde la ficha de cada uno, en la sección “Colecciones”.</p>
        ) : (
          <ul className="lista" style={{ listStyle: 'none', padding: 0, marginTop: 0 }}>
            {places.map((p) => (
              <li key={p.id}>
                <Link href={`/lugares/${p.id}`} className="card place-card">
                  {p.photo_url ? <img className="place-thumb" src={p.photo_url} alt="" /> : <ThumbPinPin fuimos={p.status === 'fuimos'} semilla={p.name.length} />}
                  <div className="place-info">
                    <h3>{p.name}</h3>
                    <span className="muted">{[p.address, p.city].filter(Boolean).join(' · ') || 'Sin dirección'}</span>
                    <div className="chips">
                      {p.category_id && <span className="chip chip-cat">{CATEGORY_LABEL[p.category_id]}</span>}
                      <span className={`chip ${p.status === 'fuimos' ? 'chip-fuimos' : 'chip-pendiente'}`}>{p.status === 'fuimos' ? '¡Fuimos!' : 'Pendiente'}</span>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="section">
        <DeleteCollection collectionId={collection.id} />
      </section>

      <BottomNav active="viajes" />
    </main>
  );
}
