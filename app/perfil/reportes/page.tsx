import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import Topbar from '@/components/Topbar';
import BottomNav from '@/components/BottomNav';
import ReporteAcciones from '@/components/ReporteAcciones';
import { TZ } from '@/lib/fechas';

export const dynamic = 'force-dynamic';

type Reporte = {
  id: string;
  user_id: string | null;
  page: string;
  description: string;
  context: { tipo?: string; navegador?: string; pantalla?: string; tema?: string; estilo?: string; instalada?: boolean } | null;
  status: 'nuevo' | 'revisando' | 'resuelto';
  created_at: string;
};
const TIPO: Record<string, string> = { error: 'Algo no funciona', visual: 'Se ve mal', idea: 'Idea' };
const ESTADOS = [
  { id: 'nuevo', txt: 'Nuevos' },
  { id: 'revisando', txt: 'Revisando' },
  { id: 'resuelto', txt: 'Resueltos' },
] as const;

function dispositivo(ua = '') {
  if (/iPhone|iPad/.test(ua)) return 'iPhone';
  if (/Android/.test(ua)) return 'Android';
  if (/Mac/.test(ua)) return 'Mac';
  if (/Windows/.test(ua)) return 'Windows';
  return 'Otro';
}

export default async function ReportesPage({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const { supabase } = await getSession();
  const { data: admin } = await supabase.rpc('is_app_admin');
  if (!admin) redirect('/perfil');
  const { estado: e } = await searchParams;
  const estado = ESTADOS.some((x) => x.id === e) ? (e as Reporte['status']) : 'nuevo';

  const [{ data }, { data: todos }] = await Promise.all([
    supabase.from('error_reports').select('id, user_id, page, description, context, status, created_at').eq('status', estado).order('created_at', { ascending: false }).limit(100),
    supabase.from('error_reports').select('status'),
  ]);
  const reportes = (data ?? []) as Reporte[];
  const cuenta = new Map<string, number>();
  for (const r of todos ?? []) cuenta.set(r.status, (cuenta.get(r.status) ?? 0) + 1);
  const ids = [...new Set(reportes.map((r) => r.user_id).filter(Boolean))] as string[];
  // Los nombres de personas de otros grupos no se ven por seguridad: se muestra "Alguien"
  const { data: gente } = ids.length ? await supabase.from('profiles').select('id, display_name').in('id', ids) : { data: [] };
  const nombre = new Map((gente ?? []).map((p) => [p.id, p.display_name ?? 'Alguien']));

  return (
    <main className="app">
      <Topbar backHref="/perfil" backLabel="Perfil" />
      <h1 className="pantalla-titulo">Reportes</h1>
      <p className="muted" style={{ margin: '2px 0 14px' }}>Lo que la gente reporta desde Pin Pin. Solo lo ves vos.</p>
      <div className="tabs" role="group" aria-label="Estado">
        {ESTADOS.map((x) => (
          <Link key={x.id} href={`/perfil/reportes?estado=${x.id}`} className="tab" aria-pressed={estado === x.id} style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>
            {x.txt} · {cuenta.get(x.id) ?? 0}
          </Link>
        ))}
      </div>
      {reportes.length === 0 ? (
        <div className="empty card" style={{ marginTop: 12 }}>
          <p style={{ margin: 0, fontWeight: 600 }}>{estado === 'nuevo' ? 'No hay reportes nuevos 🎉' : 'Nada por acá.'}</p>
        </div>
      ) : (
        <ul className="lista" style={{ listStyle: 'none', padding: 0 }}>
          {reportes.map((r) => (
            <li key={r.id} className="card reporte">
              <div className="row spread" style={{ alignItems: 'center' }}>
                <span className={`chip ${r.context?.tipo === 'idea' ? 'chip-instagram' : r.context?.tipo === 'visual' ? 'chip-fuimos' : 'chip-pendiente'}`}>
                  {TIPO[r.context?.tipo ?? 'error'] ?? 'Reporte'}
                </span>
                <span className="muted">
                  {new Date(r.created_at).toLocaleString('es-AR', { timeZone: TZ, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <p className="reporte-texto">{r.description}</p>
              <p className="muted reporte-meta">
                {r.user_id ? nombre.get(r.user_id) ?? 'Alguien' : 'Alguien'} · pantalla <code>{r.page}</code>
                <br />
                {dispositivo(r.context?.navegador)} · {r.context?.pantalla} · {r.context?.estilo === 'carpinchos' ? 'Carpinchos' : 'Fresco'} {r.context?.tema === 'dark' ? 'oscuro' : 'claro'}
                {r.context?.instalada ? ' · app instalada' : ''}
              </p>
              <ReporteAcciones id={r.id} estado={r.status} />
            </li>
          ))}
        </ul>
      )}
      <BottomNav active="perfil" />
    </main>
  );
}
