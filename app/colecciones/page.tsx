import Link from 'next/link';
import { getSession } from '@/lib/session';
import NotMember from '@/components/NotMember';
import Topbar from '@/components/Topbar';
import BottomNav from '@/components/BottomNav';
import NewCollectionForm from '@/components/NewCollectionForm';
import Ilus from '@/components/Ilus';

export const dynamic = 'force-dynamic';

type Row = { id: string; name: string; destination: string | null; starts_on: string | null; ends_on: string | null; collection_places: { count: number }[] };

function fecha(d: string | null) {
  return d ? new Date(d + 'T12:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }) : null;
}

export default async function CollectionsPage() {
  const { supabase, user, isMember } = await getSession();
  if (!isMember) return <NotMember email={user.email} />;
  const { data } = await supabase
    .from('collections')
    .select('id, name, destination, starts_on, ends_on, collection_places(count)')
    .order('created_at', { ascending: false });
  const rows = (data ?? []) as Row[];

  return (
    <main className="app">
      <Topbar />
      <h1 style={{ fontSize: 28, marginBottom: 4 }}>Viajes y colecciones</h1>
      <p className="muted" style={{ marginTop: 0 }}>Agrupen lugares por viaje o por plan, y compártanlos con un link.</p>

      {rows.length === 0 ? (
        <div className="empty card">
          <Ilus name="saludo" alt="" />
          <p style={{ margin: 0, fontWeight: 700 }}>Todavía no armaron ninguna colección.</p>
        </div>
      ) : (
        <ul className="lista" style={{ listStyle: 'none', padding: 0 }}>
          {rows.map((c) => {
            const n = c.collection_places?.[0]?.count ?? 0;
            const fechas = [fecha(c.starts_on), fecha(c.ends_on)].filter(Boolean).join(' al ');
            return (
              <li key={c.id}>
                <Link href={`/colecciones/${c.id}`} className="card place-card">
                  <Ilus name="hoja" alt="" style={{ width: 56, height: 56 }} />
                  <div className="place-info">
                    <h3>{c.name}</h3>
                    <span className="muted">
                      {[c.destination, fechas].filter(Boolean).join(' · ') || 'Sin destino'} · {n} {n === 1 ? 'lugar' : 'lugares'}
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <section className="section card" style={{ padding: 18 }}>
        <h2 style={{ fontSize: 20 }}>Nueva colección</h2>
        <NewCollectionForm userId={user.id} />
      </section>

      <BottomNav active="viajes" />
    </main>
  );
}
