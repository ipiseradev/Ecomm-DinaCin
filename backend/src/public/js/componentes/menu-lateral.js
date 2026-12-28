// menu-lateral.js: en celular, abre y cierra el menú del costado.

const lateral = document.getElementById('lateral');
const boton = document.getElementById('abrir-menu');

function abrir(abierto) {
  lateral.classList.toggle('abierto', abierto);
  boton.setAttribute('aria-expanded', abierto);
  if (abierto) lateral.querySelector('a').focus({ preventScroll: true });
}

export function iniciarMenuLateral() {
  boton.addEventListener('click', () => abrir(true));
  document.getElementById('velo').addEventListener('click', () => abrir(false));
  for (const enlace of lateral.querySelectorAll('a')) enlace.addEventListener('click', () => abrir(false));
  document.addEventListener('keydown', ({ key }) => {
    if (key === 'Escape' && lateral.classList.contains('abierto')) {
      abrir(false);
      boton.focus();
    }
  });
}
