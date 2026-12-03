import { getSession } from '@/lib/session';
import NotMember from '@/components/NotMember';
import Topbar from '@/components/Topbar';
import BottomNav from '@/components/BottomNav';
import EventForm from '@/components/EventForm';
import type { CategoryId } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function NewEventPage({ searchParams }: { searchParams: Promise<{ dia?: string; lugar?: string }> }) {
  const { supabase, user, isMember } = await getSession();
  if (!isMember) return <NotMember email={user.email} />;
  const sp = await searchParams;
  const { data } = await supabase.from('places').select('id, name, city, category_id').order('name');
  const dia = /^\d{4}-\d{2}-\d{2}$/.test(sp.dia ?? '') ? sp.dia : undefined;
  return (
    <main className="app">
      <Topbar backHref={sp.lugar ? `/lugares/${sp.lugar}` : '/calendario'} backLabel={sp.lugar ? 'Lugar' : 'Calendario'} />
      <h1 style={{ fontSize: 28, marginBottom: 4 }}>Armar un plan</h1>
      <p className="muted" style={{ marginTop: 0 }}>Queda en el calendario del grupo y cada uno dice si va.</p>
      <div className="card" style={{ padding: 18 }}>
        <EventForm
          lugares={(data ?? []) as { id: string; name: string; city: string | null; category_id: CategoryId | null }[]}
          diaInicial={dia}
          lugarInicial={sp.lugar}
        />
      </div>
      <BottomNav active="calendario" />
    </main>
  );
}
