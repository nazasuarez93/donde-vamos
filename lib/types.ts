export type CategoryId = 'desayuno' | 'almuerzo' | 'merienda' | 'cena' | 'evento';

export type Category = {
  id: CategoryId;
  name: string;
  icon: string | null;
  color: string | null;
  sort_order: number;
};

export type PlaceStatus = 'pendiente' | 'fuimos';
export type PlaceSource = 'instagram' | 'maps' | 'manual';

export type Place = {
  id: string;
  name: string;
  category_id: CategoryId | null;
  address: string | null;
  city: string | null;
  country: string | null;
  lat: number | null;
  lng: number | null;
  photo_url: string | null;
  maps_url: string | null;
  website: string | null;
  phone: string | null;
  price_level: number | null;
  opening_hours: string[] | null;
  google_place_id: string | null;
  status: PlaceStatus;
  visited_on: string | null;
  added_by: string | null;
  source: PlaceSource;
  source_url: string | null;
  created_at: string;
};

export type Review = {
  id: string;
  place_id: string;
  user_id: string;
  rating: number | null;
  comment: string | null;
  ordered: string | null;
  updated_at: string;
};

export type Profile = {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  is_member: boolean;
  current_group_id?: string | null;
  intro_vista_at?: string | null;
  guia_vista_at?: string | null;
  pasos_ocultos_at?: string | null;
  app_instalada_at?: string | null;
};

export type Group = { id: string; name: string };

export type PlaceRating = {
  place_id: string;
  avg_rating: number | null;
  ratings_count: number;
};

export const SOURCE_LABEL: Record<PlaceSource, string> = {
  instagram: 'Desde Instagram',
  maps: 'Desde Maps',
  manual: 'Carga manual',
};

export const CATEGORY_LABEL: Record<CategoryId, string> = {
  desayuno: 'Desayuno',
  almuerzo: 'Almuerzo',
  merienda: 'Merienda',
  cena: 'Cena',
  evento: 'Evento',
};

export const CATEGORY_ORDER: CategoryId[] = ['desayuno', 'almuerzo', 'merienda', 'cena', 'evento'];

export type RsvpResponse = 'voy' | 'quizas' | 'no';

export type GroupEvent = {
  id: string;
  title: string;
  starts_at: string;
  ends_at: string | null;
  place_id: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  places?: { id: string; name: string; category_id: CategoryId | null; city: string | null; address: string | null } | null;
  event_attendees?: { user_id: string; response: RsvpResponse }[];
};

export const RSVP_LABEL: Record<RsvpResponse, string> = { voy: 'Voy', quizas: 'Quizás', no: 'No puedo' };
