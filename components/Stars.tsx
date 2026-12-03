type Props = { value: number | null; size?: number; label?: string };

/** Estrellas de solo lectura (admite medios puntos visualmente redondeando). */
export default function Stars({ value, size = 16, label }: Props) {
  const v = value ?? 0;
  const full = Math.round(v);
  return (
    <span className="stars" role="img" aria-label={label ?? (value ? `${v} de 5 estrellas` : 'Sin puntaje')}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} filled={i <= full} size={size} />
      ))}
    </span>
  );
}

export function Star({ filled, size = 16 }: { filled: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={filled ? 'star-on' : 'star-off'}>
      <path
        d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
