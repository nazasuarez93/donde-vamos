import Pini from '@/components/Pini';
import BottomNavAuto from '@/components/BottomNavAuto';

/** Pantalla de carga: aparece al instante al cambiar de pantalla mientras llegan los datos. */
export default function Loading() {
  return (
    <main className="app cargando" aria-busy="true">
      <div className="cargando-cabecera">
        <span className="esq esq-circulo" />
        <span className="cargando-textos">
          <span className="esq" style={{ width: '45%', height: 14 }} />
          <span className="esq" style={{ width: '80%', height: 26 }} />
        </span>
      </div>
      <div className="cargando-pin" role="status">
        <Pini accion="marca" dice={['¡ya va!', '¡acá!']} retraso={-5.9} quieto={false} style={{ width: 88 }} className="solo-editorial" />
        <span className="cargando-texto">Cargando…</span>
      </div>
      <div className="cargando-lista" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="card cargando-tarjeta">
            <span className="esq" style={{ width: 76, height: 76, borderRadius: 18, flexShrink: 0 }} />
            <span className="cargando-textos">
              <span className="esq" style={{ width: '60%', height: 16 }} />
              <span className="esq" style={{ width: '85%', height: 12 }} />
              <span className="esq" style={{ width: '40%', height: 12 }} />
            </span>
          </div>
        ))}
      </div>
      <BottomNavAuto />
    </main>
  );
}
