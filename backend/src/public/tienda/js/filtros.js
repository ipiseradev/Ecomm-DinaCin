// filtros.js: categoría, disponibilidad y precio. En celular están en un panel plegado.

const buscarId = (id) => document.getElementById(id);
const formulario = buscarId('filtros');
const abrir = buscarId('abrir-filtros');

// Cada rango incluye el "hasta".
const PRECIOS = {
  '': [0, Infinity],
  1: [0, 2000],
  2: [2001, 3500],
  3: [3501, 7000],
  4: [7001, Infinity],
};

const elegidos = () => ({
  categoria: formulario.elements.categoria.value,
  precio: formulario.elements.precio.value,
  conStock: formulario.elements.stock.checked,
});

export const categoriaElegida = () => elegidos().categoria;

export function pasaLosFiltros(producto) {
  const { categoria, precio, conStock } = elegidos();
  const [desde, hasta] = PRECIOS[precio];
  return (categoria === '' || producto.categoria === categoria)
    && producto.precio >= desde && producto.precio <= hasta
    && (!conStock || producto.disponible);
}

function actualizarBotones() {
  const { categoria, precio, conStock } = elegidos();
  for (const acceso of document.querySelectorAll('[data-categoria][aria-pressed]')) {
    acceso.setAttribute('aria-pressed', acceso.dataset.categoria === categoria);
  }
  const cuantos = [categoria, precio, conStock].filter(Boolean).length;
  buscarId('buscar-categoria').value = categoria;
  buscarId('filtros-activos').textContent = cuantos ? `(${cuantos})` : '';
  buscarId('limpiar-filtros').hidden = cuantos === 0;
}

function abrirPanel(abierto) {
  formulario.classList.toggle('abierto', abierto);
  abrir.setAttribute('aria-expanded', abierto);
}

export function limpiarFiltros() {
  formulario.reset();
  actualizarBotones();
}

// Desde los accesos de arriba: muestra la categoría entera, sin los otros filtros.
export function elegirCategoria(categoria) {
  formulario.reset();
  formulario.elements.categoria.value = categoria;
  actualizarBotones();
}

// Desde el selector del buscador: cambia la categoría y deja los otros filtros.
export function ponerCategoria(categoria) {
  formulario.elements.categoria.value = categoria;
  actualizarBotones();
}

// En celular el botón de abajo dice cuántos productos se van a ver.
export function contarResultados(cuantos) {
  buscarId('ver-resultados').textContent = `Ver ${cuantos} ${cuantos === 1 ? 'producto' : 'productos'}`;
}

export function iniciarFiltros(alCambiar) {
  const cambiar = () => { actualizarBotones(); alCambiar(); };
  formulario.addEventListener('change', cambiar);
  formulario.addEventListener('submit', (evento) => evento.preventDefault());
  buscarId('limpiar-filtros').addEventListener('click', () => {
    limpiarFiltros();
    alCambiar();
  });
  abrir.addEventListener('click', () => abrirPanel(abrir.getAttribute('aria-expanded') !== 'true'));
  buscarId('ver-resultados').addEventListener('click', () => {
    abrirPanel(false);
    abrir.focus();
    buscarId('productos').scrollIntoView();
  });
  actualizarBotones();
}
