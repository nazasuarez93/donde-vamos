import { getSession } from '@/lib/session';
import NotMember from '@/components/NotMember';
import Topbar from '@/components/Topbar';
import BottomNav from '@/components/BottomNav';
import MapLoader from '@/components/MapLoader';
import type { MapPlace } from '@/components/MapView';

export const dynamic = 'force-dynamic';

export default async function MapPage() {
  const { supabase, user, isMember, group } = await getSession();
  if (!isMember) return <NotMember email={user.email} />;
  const [{ data }, { count: total }] = await Promise.all([
    supabase
      .from('places')
      .select('id, name, category_id, city, address, lat, lng, status')
      .not('lat', 'is', null)
      .not('lng', 'is', null),
    supabase.from('places').select('id', { count: 'exact', head: true }),
  ]);
  const places = (data ?? []) as MapPlace[];
  const missing = (total ?? 0) - places.length;

  return (
    <main className="app">
      <Topbar seccion="Mapa" titulo={['¿qué queda', 'cerca?']} groupName={group?.name} />
      <MapLoader places={places} />
      {missing > 0 && (
        <p className="muted" style={{ marginTop: 0 }}>
          {missing} {missing === 1 ? 'lugar no tiene' : 'lugares no tienen'} ubicación. Editalos y usá “Completar datos con Google”.
        </p>
      )}
      <BottomNav active="mapa" />
    </main>
  );
}
