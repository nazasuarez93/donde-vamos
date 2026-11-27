import { notFound } from 'next/navigation';
import { getSession } from '@/lib/session';
import NotMember from '@/components/NotMember';
import Topbar from '@/components/Topbar';
import BottomNav from '@/components/BottomNav';
import PlaceForm from '@/components/PlaceForm';
import type { Place } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function EditPlacePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user, isMember } = await getSession();
  if (!isMember) return <NotMember email={user.email} />;
  const { data: place } = await supabase.from('places').select('*').eq('id', id).maybeSingle<Place>();
  if (!place) notFound();
  return (
    <main className="app">
      <Topbar backHref={`/lugares/${id}`} backLabel="Volver al lugar" />
      <h1 style={{ fontSize: 28, marginBottom: 14 }}>Editar lugar</h1>
      <div className="card" style={{ padding: 18 }}>
        <PlaceForm userId={user.id} place={place} />
      </div>
      <BottomNav active="inicio" />
    </main>
  );
}
