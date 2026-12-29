// carrusel.js: los banners de la portada. Se pasan con el dedo, con las flechas o solos.

const CADA = 6000; // milisegundos

export function iniciarCarrusel() {
  const carrusel = document.getElementById('carrusel');
  const pista = carrusel.querySelector('.pista');
  const banners = [...pista.children];
  const puntos = [...carrusel.querySelectorAll('.puntos button')];
  const pausa = carrusel.querySelector('.pausa');
  const calmo = window.matchMedia('(prefers-reduced-motion: reduce)');
  let actual = 0;
  let detenido = calmo.matches; // si pidió menos movimiento, no avanza solo

  // Los banners que no se ven no reciben el foco ni se leen.
  function marcar(n) {
    actual = n;
    banners.forEach((banner, i) => { banner.inert = i !== n; });
    puntos.forEach((punto, i) => punto.setAttribute('aria-current', i === n));
  }

  function ir(n) {
    const destino = (n + banners.length) % banners.length;
    pista.scrollTo({ left: destino * pista.clientWidth, behavior: calmo.matches ? 'auto' : 'smooth' });
  }

  function detener(valor) {
    detenido = valor;
    carrusel.classList.toggle('detenido', valor);
    pausa.setAttribute('aria-label', valor ? 'Reanudar el carrusel' : 'Pausar el carrusel');
  }

  pista.addEventListener('scroll', () => {
    if (pista.clientWidth === 0) return; // está oculto
    const n = Math.round(pista.scrollLeft / pista.clientWidth);
    if (n !== actual) marcar(n);
  }, { passive: true });

  // Si la persona lo maneja, deja de avanzar solo.
  carrusel.querySelector('.anterior').addEventListener('click', () => { detener(true); ir(actual - 1); });
  carrusel.querySelector('.siguiente').addEventListener('click', () => { detener(true); ir(actual + 1); });
  puntos.forEach((punto, i) => punto.addEventListener('click', () => { detener(true); ir(i); }));
  pista.addEventListener('pointerdown', () => detener(true));
  pausa.addEventListener('click', () => detener(!detenido));

  setInterval(() => {
    const enUso = carrusel.matches(':hover') || pista.contains(document.activeElement);
    if (!detenido && !enUso && !document.hidden && pista.clientWidth > 0) ir(actual + 1);
  }, CADA);

  detener(detenido);
  marcar(0);
}
