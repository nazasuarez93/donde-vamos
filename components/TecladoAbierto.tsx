'use client';

import { useEffect } from 'react';

// Esconde la barra de abajo mientras el teclado está abierto (iPhone/Android).
export default function TecladoAbierto() {
  useEffect(() => {
    const html = document.documentElement;
    const esCampo = (el: EventTarget | null) =>
      el instanceof HTMLElement && (el.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]), textarea, select') || el.isContentEditable);
    const alEnfocar = (e: FocusEvent) => { if (esCampo(e.target)) html.classList.add('teclado-abierto'); };
    const alSalir = () => setTimeout(() => { if (!esCampo(document.activeElement)) html.classList.remove('teclado-abierto'); }, 60);
    document.addEventListener('focusin', alEnfocar);
    document.addEventListener('focusout', alSalir);
    return () => { document.removeEventListener('focusin', alEnfocar); document.removeEventListener('focusout', alSalir); html.classList.remove('teclado-abierto'); };
  }, []);
  return null;
}
