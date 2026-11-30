import { getSession } from '@/lib/session';
import NotMember from '@/components/NotMember';
import Topbar from '@/components/Topbar';
import BottomNav from '@/components/BottomNav';
import PlacesList from '@/components/PlacesList';
import BotHomeCard from '@/components/BotHomeCard';
import type { BotStatus } from '@/lib/bot';
import type { Place, PlaceRating, Profile } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { supabase, user, profile, isMember, group } = await getSession();
  if (!isMember) return <NotMember email={user.email} />;

  const [placesRes, ratingsRes, profilesRes, tagsRes, placeTagsRes, botRes] = await Promise.all([
    supabase.from('places').select('*').order('created_at', { ascending: false }),
    supabase.from('place_ratings').select('place_id, avg_rating, ratings_count'),
    supabase.from('profiles').select('id, display_name, avatar_url, is_member'),
    supabase.from('tags').select('id, name').order('name'),
    supabase.from('place_tags').select('place_id, tag_id'),
    supabase.rpc('my_bot_status'),
  ]);
  const bot = botRes.data as BotStatus | null;

  return (
    <main className="app">
      <Topbar groupName={group?.name} greetName={profile?.display_name ?? null} />
      {bot && !bot.linked && <BotHomeCard hasPhone={bot.has_phone} />}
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
