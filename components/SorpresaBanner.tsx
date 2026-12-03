import Link from 'next/link';
import Icono from '@/components/Icono';
import Ilus from '@/components/Ilus';
import SorpresaIntro from '@/components/SorpresaIntro';
import type { CategoryId } from '@/lib/types';

const FRASE: Record<CategoryId, [string, string]> = {
  desayuno: ['¡a desayunar!', '¡café!'],
  almuerzo: ['¡a almorzar!', 'ñam ñam'],
  merienda: ['¡a merendar!', 'ñam ñam'],
  cena: ['¡a cenar!', '¡qué rico!'],
  evento: ['¡a bailar!', '♪ ♫'],
};

/** Cartel de "¡tenemos ganador!" cuando Sorprendeme elige un lugar. */
export default function SorpresaBanner({ placeId, nombre, categoria }: { placeId: string; nombre: string; categoria: CategoryId | null }) {
  const dice = categoria ? FRASE[categoria] : (['¡este!', '¡vamos!'] as [string, string]);
  return (
    <>
    <SorpresaIntro key={placeId} nombre={nombre} />
    <section className="sorpresa" aria-label="Lugar elegido por Sorprendeme">
      <span className="sorpresa-confeti" aria-hidden="true">
        {Array.from({ length: 18 }, (_, i) => (
          <i key={i} style={{ '--i': i } as React.CSSProperties} />
        ))}
      </span>
      <div className="sorpresa-fila">
        <div className="sorpresa-textos">
          <h2 className="sorpresa-titulo" data-largo={nombre.length > 28 ? 'mucho' : nombre.length > 16 ? 'medio' : undefined}>
            ¡hoy les toca <span className="hoy-resaltado">{nombre}!</span>
          </h2>
        </div>
        <Ilus name="saludo" alt="" style={{ width: 96 }} accion={categoria === 'evento' ? 'baila' : 'come'} dice={dice} retraso={-5.6} />
      </div>
      <div className="sorpresa-botones">
        <Link href={`/calendario/nuevo?lugar=${placeId}`} className="btn btn-primario btn-chico">
          Armar plan
        </Link>
        {/* Enlace común (no Link): /sorpresa es una ruta que redirige */}
        <a href={`/sorpresa?no=${placeId}`} className="btn btn-suave btn-chico sorpresa-otro">
          <Icono name="azar" size={18} />
          Elegir otro
        </a>
      </div>
    </section>
    </>
  );
}
