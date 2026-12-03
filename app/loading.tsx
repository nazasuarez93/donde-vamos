import Pini from '@/components/Pini';
import BottomNavAuto from '@/components/BottomNavAuto';

/** Pantalla de carga: aparece al instante al cambiar de pantalla mientras llegan los datos. */
export default function Loading() {
  return (
    <main className="app cargando" aria-busy="true">
      <div className="cargando-pin" role="status">
        <Pini accion="marca" dice={['¡ya va!', '¡acá!']} retraso={-5.9} style={{ width: 96 }} className="solo-editorial" />
        <span className="cargando-texto">Cargando…</span>
      </div>
      <BottomNavAuto />
    </main>
  );
}
