import Topbar from '@/components/Topbar';
import BottomNav from '@/components/BottomNav';
import StylePicker from '@/components/StylePicker';
import ThemePicker from '@/components/ThemePicker';

export default function AparienciaPage() {
  return (
    <main className="app">
      <Topbar backHref="/perfil" backLabel="Perfil" />
      <h1 className="pantalla-titulo">Apariencia</h1>
      <p className="muted" style={{ margin: '2px 0 16px' }}>Se guarda en este celular.</p>
      <StylePicker />
      <div className="section">
        <ThemePicker titulo="Modo" />
      </div>
      <BottomNav active="perfil" />
    </main>
  );
}
