// desplegable.js: paneles chicos que se abren al lado de un botón
// (los tres puntos, el filtro y las notificaciones). Hay uno abierto por vez.

const MARGEN = 8;
let abierto = null; // { panel, boton }

export function alternarDesplegable(panel, boton) {
  const eraEste = abierto?.boton === boton;
  cerrarDesplegable();
  if (eraEste) return;

  panel.showPopover();
  boton.setAttribute('aria-expanded', 'true');
  abierto = { panel, boton };
  ubicar(panel, boton);
  panel.querySelector('button, select')?.focus({ preventScroll: true });
}

export function cerrarDesplegable() {
  if (!abierto) return;
  const { panel, boton } = abierto;
  abierto = null;
  const teniaElFoco = panel.contains(document.activeElement);
  panel.hidePopover();
  boton.setAttribute('aria-expanded', 'false');
  if (teniaElFoco) boton.focus({ preventScroll: true });
}

// Debajo del botón y alineado a su derecha; si no entra, arriba.
function ubicar(panel, boton) {
  const b = boton.getBoundingClientRect();
  const alto = panel.offsetHeight;
  const entraAbajo = b.bottom + alto + MARGEN <= innerHeight;
  const arriba = entraAbajo ? b.bottom + 4 : b.top - alto - 4;
  panel.style.top = `${Math.max(MARGEN, Math.min(arriba, innerHeight - alto - MARGEN))}px`;
  panel.style.left = `${Math.max(MARGEN, b.right - panel.offsetWidth)}px`;
}

// Se cierra al tocar afuera, con Escape o si se mueve la página.
document.addEventListener('pointerdown', ({ target }) => {
  if (abierto && !abierto.panel.contains(target) && !abierto.boton.contains(target)) cerrarDesplegable();
});
document.addEventListener('keydown', ({ key }) => {
  if (key === 'Escape') cerrarDesplegable();
});
document.addEventListener('scroll', ({ target }) => {
  if (abierto && target.contains(abierto.boton)) cerrarDesplegable();
}, true);
window.addEventListener('resize', cerrarDesplegable);
