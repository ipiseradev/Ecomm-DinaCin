// filtros.js: precio, marca, categoría y disponibilidad. En celular están en un panel plegado.

import { enPesos } from './formato.js';
import { esDeMarca, marcasPresentes } from './marcas.js';

const PASO = 100; // de a cuánto se mueven las manijas del precio

const buscarId = (id) => document.getElementById(id);
const formulario = buscarId('filtros');
const abrir = buscarId('abrir-filtros');
const desde = buscarId('precio-desde');
const hasta = buscarId('precio-hasta');

const CUANTAS_NOVEDADES = 10;

// Las novedades: los últimos cargados que tienen foto y stock.
export const novedadesDe = (productos) => productos
  .filter((p) => p.foto && p.disponible)
  .sort((a, b) => b.id - a.id)
  .slice(0, CUANTAS_NOVEDADES);

export const esMaquillaje = ({ categoria }) => categoria === 'Labios' || categoria === 'Ojos';

let novedades = new Set(); // sus números (id)

// Además de las categorías guardadas, hay dos grupos que solo existen en la tienda.
function esDeCategoria(producto, categoria) {
  if (categoria === 'maquillaje') return esMaquillaje(producto);
  if (categoria === 'novedades') return novedades.has(producto.id);
  return categoria === '' || producto.categoria === categoria;
}

let rango = null; // [mínimo, máximo] ya aplicado con "Filtrar"; null: todos los precios

const marcasElegidas = () => [...formulario.querySelectorAll('input[name=marca]:checked')]
  .map((casilla) => casilla.value);

const elegidos = () => ({
  categoria: formulario.elements.categoria.value,
  conStock: formulario.elements.stock.checked,
  marcas: marcasElegidas(),
});

export const categoriaElegida = () => elegidos().categoria;

export function pasaLosFiltros(producto) {
  const { categoria, conStock, marcas } = elegidos();
  return esDeCategoria(producto, categoria)
    && (!rango || (producto.precio >= rango[0] && producto.precio <= rango[1]))
    && (marcas.length === 0 || marcas.some((marca) => esDeMarca(producto, marca)))
    && (!conStock || producto.disponible);
}

// Muestra lo que marcan las manijas y pinta el tramo elegido de la barra.
function pintarPrecio() {
  const [minimo, maximo] = [Number(desde.min), Number(desde.max)];
  const lugar = (valor) => `${((valor - minimo) / (maximo - minimo || 1)) * 100}%`;
  const barra = buscarId('barra-precio');
  barra.style.setProperty('--desde', lugar(Number(desde.value)));
  barra.style.setProperty('--hasta', lugar(Number(hasta.value)));
  // Con las dos manijas en la punta derecha, la de abajo tiene que quedar encima.
  desde.style.zIndex = Number(desde.value) > (minimo + maximo) / 2 ? 2 : 0;
  buscarId('precio-elegido').textContent = `${enPesos(Number(desde.value))} – ${enPesos(Number(hasta.value))}`;
}

function quitarPrecio() {
  rango = null;
  desde.value = desde.min;
  hasta.value = hasta.max;
  pintarPrecio();
}

// Cuando llegan los productos: los límites del precio y las marcas con su cantidad.
export function armarFiltros(productos) {
  novedades = new Set(novedadesDe(productos).map((p) => p.id));
  const precios = productos.map((p) => p.precio);
  const minimo = Math.floor(Math.min(...precios) / PASO) * PASO;
  const maximo = Math.ceil(Math.max(...precios) / PASO) * PASO;
  const hayRango = productos.length > 0 && maximo > minimo;
  buscarId('filtro-precio').hidden = !hayRango;
  if (hayRango) {
    for (const [manija, valor] of [[desde, rango?.[0] ?? minimo], [hasta, rango?.[1] ?? maximo]]) {
      manija.min = minimo;
      manija.max = maximo;
      manija.step = PASO;
      manija.value = valor;
    }
    pintarPrecio();
  }

  const antes = new Set(marcasElegidas());
  const presentes = marcasPresentes(productos);
  buscarId('filtro-marcas').hidden = presentes.length === 0;
  buscarId('filtro-marcas-lista').replaceChildren(...presentes.map(({ marca, cantidad }) => {
    const fila = document.createElement('label');
    const casilla = document.createElement('input');
    casilla.type = 'checkbox';
    casilla.name = 'marca';
    casilla.value = marca;
    casilla.checked = antes.has(marca);
    const numero = document.createElement('span');
    numero.className = 'cuantos';
    numero.textContent = cantidad;
    fila.append(casilla, marca, numero);
    return fila;
  }));
}

function actualizarBotones() {
  const { categoria, conStock, marcas } = elegidos();
  for (const acceso of document.querySelectorAll('[data-categoria][aria-pressed]')) {
    acceso.setAttribute('aria-pressed', acceso.dataset.categoria === categoria);
  }
  const cuantos = [categoria, conStock, rango].filter(Boolean).length + marcas.length;
  buscarId('filtros-activos').textContent = cuantos ? `(${cuantos})` : '';
  buscarId('limpiar-filtros').hidden = cuantos === 0;
}

function abrirPanel(abierto) {
  formulario.classList.toggle('abierto', abierto);
  abrir.setAttribute('aria-expanded', abierto);
}

function reiniciar() {
  formulario.reset();
  quitarPrecio();
}

export function limpiarFiltros() {
  reiniciar();
  actualizarBotones();
}

// Desde los accesos de arriba: muestra la categoría entera, sin los otros filtros.
export function elegirCategoria(categoria) {
  reiniciar();
  formulario.elements.categoria.value = categoria;
  actualizarBotones();
}

// En celular el botón de abajo dice cuántos productos se van a ver.
export function contarResultados(cuantos) {
  buscarId('ver-resultados').textContent = `Ver ${cuantos} ${cuantos === 1 ? 'producto' : 'productos'}`;
}

export function iniciarFiltros(alCambiar) {
  const cambiar = () => { actualizarBotones(); alCambiar(); };

  formulario.addEventListener('change', ({ target }) => {
    if (target.type !== 'range') cambiar(); // el precio se aplica recién al tocar "Filtrar"
  });
  formulario.addEventListener('submit', (evento) => evento.preventDefault());

  // Las manijas no se cruzan.
  desde.addEventListener('input', () => {
    if (Number(desde.value) > Number(hasta.value)) desde.value = hasta.value;
    pintarPrecio();
  });
  hasta.addEventListener('input', () => {
    if (Number(hasta.value) < Number(desde.value)) hasta.value = desde.value;
    pintarPrecio();
  });
  buscarId('filtrar-precio').addEventListener('click', () => {
    const todo = desde.value === desde.min && hasta.value === hasta.max;
    rango = todo ? null : [Number(desde.value), Number(hasta.value)];
    cambiar();
  });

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
