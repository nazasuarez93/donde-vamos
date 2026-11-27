import { getSession } from '@/lib/session';
import NotMember from '@/components/NotMember';
import Topbar from '@/components/Topbar';
import BottomNav from '@/components/BottomNav';
import PlaceForm from '@/components/PlaceForm';

export const dynamic = 'force-dynamic';

export default async function NewPlacePage() {
  const { user, isMember } = await getSession();
  if (!isMember) return <NotMember email={user.email} />;
  return (
    <main className="app">
      <Topbar backHref="/" backLabel="Lugares" />
      <h1 style={{ fontSize: 28, marginBottom: 14 }}>Agregar un lugar</h1>
      <div className="card" style={{ padding: 18 }}>
        <PlaceForm userId={user.id} />
      </div>
      <BottomNav active="agregar" />
    </main>
  );
}
