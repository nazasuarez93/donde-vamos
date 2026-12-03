/** Íconos de línea del estilo fresco (trazo grueso, color del texto). */
const PATHS: Record<string, React.ReactNode> = {
  casa: <><path d="M4 11.5 12 4l8 7.5" /><path d="M6 10v9.5h12V10" /><path d="M10 19.5v-5h4v5" /></>,
  mapa: <><path d="M9 4.5 3.5 6.5v13l5.5-2 6 2 5.5-2v-13l-5.5 2z" /><path d="M9 4.5v13M15 6.5v13" /></>,
  mas: <path d="M12 5v14M5 12h14" />,
  marcador: <path d="M7 3.5h10v17l-5-3.6-5 3.6z" />,
  usuario: <><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" /></>,
  corazon: <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" />,
  azar: <path d="M4 7h3.5c4 0 5 10 9 10H20M4 17h3.5c1.5 0 2.5-1.3 3.4-3M14.1 10c.9-1.7 1.9-3 3.4-3H20M18 4.5 20.5 7 18 9.5M18 14.5l2.5 2.5-2.5 2.5" />,
  cubiertos: <path d="M7 3v5a2 2 0 0 0 4 0V3M9 3v18M17 21V3c-2.2 1.4-3 5.5-3 8.5 0 1.4 1.3 2.5 3 2.5" />,
  entrada: <><path d="M4 7.5h16v3a1.5 1.5 0 0 0 0 3v3H4v-3a1.5 1.5 0 0 0 0-3z" /><path d="M10 7.5v9" strokeDasharray="1.6 1.8" /></>,
  brujula: <><circle cx="12" cy="12" r="8.5" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></>,
  guardado: <path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" />,
  calendario: <><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  reloj: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  grupo: <><circle cx="9" cy="9" r="3.2" /><path d="M3.5 19.5a5.5 5.5 0 0 1 11 0" /><circle cx="16.5" cy="8.5" r="2.6" /><path d="M15.5 14.2a4.6 4.6 0 0 1 5 5.3" /></>,
  compartir: <><circle cx="18" cy="5.5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="18.5" r="2.5" /><path d="M8.2 10.9l7.6-4.2M8.2 13.1l7.6 4.2" /></>,
  pin: <><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>,
};

export type IconName = keyof typeof PATHS;

export default function Icono({ name, size = 24, className, style }: { name: string; size?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={style}
    >
      {PATHS[name]}
    </svg>
  );
}
