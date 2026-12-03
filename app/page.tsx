import { getSession } from '@/lib/session';
import NotMember from '@/components/NotMember';
import Topbar from '@/components/Topbar';
import BottomNav from '@/components/BottomNav';
import PlacesList from '@/components/PlacesList';
import BotHomeCard from '@/components/BotHomeCard';
import type { BotStatus } from '@/lib/bot';
import type { Group, GroupEvent, Place, PlaceRating, Profile } from '@/lib/types';
import EventCard from '@/components/EventCard';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { supabase, user, profile, isMember, group } = await getSession();
  if (!isMember) return <NotMember email={user.email} />;

  const [placesRes, ratingsRes, profilesRes, tagsRes, placeTagsRes, botRes, proxRes, gruposRes] = await Promise.all([
    supabase.from('places').select('*').order('created_at', { ascending: false }),
    supabase.from('place_ratings').select('place_id, avg_rating, ratings_count'),
    supabase.from('profiles').select('id, display_name, avatar_url, is_member'),
    supabase.from('tags').select('id, name').order('name'),
    supabase.from('place_tags').select('place_id, tag_id'),
    supabase.rpc('my_bot_status'),
    supabase
      .from('events')
      .select('id, title, starts_at, ends_at, place_id, notes, created_by, created_at, places(id, name, category_id, city, address), event_attendees(user_id, response)')
      .gte('starts_at', new Date(Date.now() - 3 * 3600_000).toISOString())
      .order('starts_at')
      .limit(1),
    supabase.from('group_members').select('joined_at, groups(id, name)').eq('user_id', user.id).order('joined_at'),
  ]);
  const grupos = (gruposRes.data ?? [])
    .map((r) => (Array.isArray(r.groups) ? r.groups[0] : r.groups) as Group | null)
    .filter((g): g is Group => Boolean(g));
  const proximo = ((proxRes.data ?? []) as unknown as GroupEvent[])[0];
  const nombres = new Map(((profilesRes.data ?? []) as Profile[]).map((p) => [p.id, p.display_name ?? '']));
  const bot = botRes.data as BotStatus | null;

  return (
    <main className="app">
      <Topbar groupName={group?.name} groupId={group?.id} groups={grupos} greetName={profile?.display_name ?? null} />
      {bot && !bot.linked && <BotHomeCard hasPhone={bot.has_phone} />}
      {proximo && (
        <section className="proximo-plan" aria-label="Próximo plan">
          <div className="row spread" style={{ marginBottom: 8 }}>
            <h2 style={{ fontSize: 16, margin: 0 }}>Próximo plan</h2>
            <Link href="/calendario" className="muted" style={{ textDecoration: 'none' }}>Ver calendario</Link>
          </div>
          <EventCard ev={proximo} meId={user.id} nombres={nombres} />
        </section>
      )}
      <PlacesList
        places={(placesRes.data ?? []) as Place[]}
        ratings={(ratingsRes.data ?? []) as PlaceRating[]}
        profiles={(profilesRes.data ?? []) as Profile[]}
        meId={user.id}
        tags={(tagsRes.data ?? []) as { id: string; name: string }[]}
        placeTags={(placeTagsRes.data ?? []) as { place_id: string; tag_id: string }[]}
      />
      <BottomNav active="inicio" />
    </main>
  );
}
