/** Fechas del calendario: todo se muestra y se guarda en hora de Argentina. */
export const TZ = 'America/Argentina/Buenos_Aires';

function partes(d: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return { y: p.year, m: p.month, d: p.day, hh: p.hour, mm: p.minute };
}

/** 'YYYY-MM-DD' del día en Argentina. */
export function ymd(iso: string | Date) {
  const p = partes(typeof iso === 'string' ? new Date(iso) : iso);
  return `${p.y}-${p.m}-${p.d}`;
}
/** 'HH:MM' en Argentina. */
export function hhmm(iso: string) {
  const p = partes(new Date(iso));
  return `${p.hh}:${p.mm}`;
}
export const hoy = () => ymd(new Date());
/** Fecha y hora elegidas en Argentina (UTC-3, sin horario de verano) a ISO. */
export const aIso = (fecha: string, hora: string) => `${fecha}T${hora || '00:00'}:00-03:00`;

const D = (s: string) => new Date(`${s}T12:00:00-03:00`);
const may = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
export const diaLargo = (s: string) => may(D(s).toLocaleDateString('es-AR', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' }));
export const diaCorto = (s: string) => D(s).toLocaleDateString('es-AR', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short' });
export const nombreMes = (mes: string) => may(D(`${mes}-01`).toLocaleDateString('es-AR', { timeZone: TZ, month: 'long', year: 'numeric' }));

/** 'YYYY-MM' sumando n meses. */
export function otroMes(mes: string, n: number) {
  const [y, m] = mes.split('-').map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
}

/** Semanas del mes (lunes a domingo); null = día de otro mes. */
export function semanas(mes: string): (string | null)[][] {
  const [y, m] = mes.split('-').map(Number);
  const dias = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const primero = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; // 0 = lunes
  const celdas: (string | null)[] = Array(primero).fill(null);
  for (let d = 1; d <= dias; d++) celdas.push(`${mes}-${String(d).padStart(2, '0')}`);
  while (celdas.length % 7) celdas.push(null);
  const out: (string | null)[][] = [];
  for (let i = 0; i < celdas.length; i += 7) out.push(celdas.slice(i, i + 7));
  return out;
}
export const mesCorto = (s: string) => D(s).toLocaleDateString('es-AR', { timeZone: TZ, month: 'short' }).replace('.', '');
export const semCorto = (s: string) => D(s).toLocaleDateString('es-AR', { timeZone: TZ, weekday: 'short' }).replace('.', '');
