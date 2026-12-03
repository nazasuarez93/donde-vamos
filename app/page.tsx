import { getSession } from '@/lib/session';
import NotMember from '@/components/NotMember';
import Topbar from '@/components/Topbar';
import BottomNav from '@/components/BottomNav';
import PlacesList from '@/components/PlacesList';
import BotHomeCard from '@/components/BotHomeCard';
import type { BotStatus } from '@/lib/bot';
import type { Group, GroupEvent, Place, PlaceRating, Profile } from '@/lib/types';
import EventCard from '@/components/EventCard';
import Presentacion from '@/components/Presentacion';
import GuiaPantalla from '@/components/GuiaPantalla';
import PrimerosPasos from '@/components/PrimerosPasos';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { supabase, user, profile, isMember, group } = await getSession();
  if (!isMember) return <NotMember email={user.email} />;

  const [placesRes, ratingsRes, profilesRes, tagsRes, placeTagsRes, botRes, proxRes, gruposRes, miembrosRes, invitesRes] = await Promise.all([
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
    supabase.from('group_members').select('user_id', { count: 'exact', head: true }).eq('group_id', group?.id ?? ''),
    supabase.from('group_invites').select('token', { count: 'exact', head: true }).eq('group_id', group?.id ?? ''),
  ]);
  const lugares = (placesRes.data ?? []) as Place[];
  const pasos = {
    grupo: group?.name ?? '',
    lugar: lugares.length ? lugares[lugares.length - 1].name : null,
    invitar: (miembrosRes.count ?? 1) > 1 || (invitesRes.count ?? 0) > 0,
    bot: Boolean((botRes.data as BotStatus | null)?.linked),
    instalada: Boolean(profile?.app_instalada_at),
  };
  const mostrarPasos = !profile?.pasos_ocultos_at;
  const grupos = (gruposRes.data ?? [])
    .map((r) => (Array.isArray(r.groups) ? r.groups[0] : r.groups) as Group | null)
    .filter((g): g is Group => Boolean(g));
  const proximo = ((proxRes.data ?? []) as unknown as GroupEvent[])[0];
  const nombres = new Map(((profilesRes.data ?? []) as Profile[]).map((p) => [p.id, p.display_name ?? '']));
  const bot = botRes.data as BotStatus | null;

  return (
    <main className="app">
      <Topbar groupName={group?.name} groupId={group?.id} groups={grupos} greetName={profile?.display_name ?? null} />
      {!profile?.intro_vista_at && <Presentacion />}
      {!profile?.guia_vista_at && <GuiaPantalla esperarIntro={!profile?.intro_vista_at} />}
      {mostrarPasos ? <PrimerosPasos pasos={pasos} /> : bot && !bot.linked && <BotHomeCard hasPhone={bot.has_phone} />}
      {proximo && (
        <section className="proximo-plan" aria-label="Próximo plan">
          <div className="row spread" style={{ marginBottom: 8 }}>
            <h2 className="proximo-kicker">Próximo plan</h2>
            <Link href="/calendario" className="muted" style={{ textDecoration: 'none' }}>Ver calendario</Link>
          </div>
          <EventCard ev={proximo} meId={user.id} nombres={nombres} />
        </section>
      )}
      <h2 className="titulo-seccion">Lugares del grupo <span className="titulo-cuenta">· {lugares.length}</span></h2>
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
