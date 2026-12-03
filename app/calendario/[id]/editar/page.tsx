import { notFound } from 'next/navigation';
import { getSession } from '@/lib/session';
import NotMember from '@/components/NotMember';
import Topbar from '@/components/Topbar';
import BottomNav from '@/components/BottomNav';
import EventForm from '@/components/EventForm';
import type { CategoryId, GroupEvent } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, user, isMember } = await getSession();
  if (!isMember) return <NotMember email={user.email} />;
  const { id } = await params;
  const [evRes, lugaresRes] = await Promise.all([
    supabase.from('events').select('id, title, starts_at, ends_at, place_id, notes, created_by, created_at').eq('id', id).maybeSingle(),
    supabase.from('places').select('id, name, city, category_id').order('name'),
  ]);
  if (!evRes.data) notFound();
  return (
    <main className="app">
      <Topbar backHref={`/calendario/${id}`} backLabel="Plan" />
      <h1 style={{ fontSize: 28, marginBottom: 12 }}>Editar plan</h1>
      <div className="card" style={{ padding: 18 }}>
        <EventForm
          evento={evRes.data as GroupEvent}
          lugares={(lugaresRes.data ?? []) as { id: string; name: string; city: string | null; category_id: CategoryId | null }[]}
        />
      </div>
      <BottomNav active="calendario" />
    </main>
  );
}
