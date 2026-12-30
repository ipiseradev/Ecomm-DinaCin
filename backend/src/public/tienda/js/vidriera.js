// vidriera.js: las fotos de los rubros y categorías de la portada, y las filas "Novedades"
// y "Maquillaje", con los productos que trae el servidor. En config.js se eligen las fotos.

import { CONFIG } from './config.js';
import { esMaquillaje, novedadesDe } from './filtros.js';
import { armarEnGrilla, tocarEnGrilla } from './grilla.js';
import { ponerImagen } from './tarjeta.js';

const CUANTOS_DE_MAQUILLAJE = 5;

const buscarId = (id) => document.getElementById(id);
const portada = buscarId('portada');
let catalogo = [];

// La foto del producto elegido; si ya no está, la de otro del mismo grupo. Es decorativa:
// el botón ya tiene el nombre.
function ponerFotos(selector, elegidos) {
  for (const boton of document.querySelectorAll(selector)) {
    const { categoria } = boton.dataset;
    const conFoto = catalogo.filter((p) => p.foto);
    const producto = conFoto.find((p) => p.id === elegidos[categoria])
      ?? conFoto.find((p) => (categoria === 'maquillaje' ? esMaquillaje(p) : p.categoria === categoria));
    if (producto) ponerImagen(boton.querySelector('.imagen'), producto, '');
  }
}

// Las tarjetas son las mismas de la Tienda, así se comportan igual.
function ponerFila(id, productos) {
  buscarId(`${id}-lista`).replaceChildren(...productos.map(armarEnGrilla));
  buscarId(id).hidden = productos.length === 0;
}

// Los elegidos a mano primero; el resto, del más nuevo al más viejo.
function deMaquillaje() {
  const elegidos = CONFIG.vidriera.maquillaje;
  const puesto = ({ id }) => (elegidos.includes(id) ? elegidos.indexOf(id) : elegidos.length);
  return catalogo
    .filter((p) => p.foto && p.disponible && esMaquillaje(p))
    .sort((a, b) => puesto(a) - puesto(b) || b.id - a.id)
    .slice(0, CUANTOS_DE_MAQUILLAJE);
}

export function iniciarVidriera() {
  portada.addEventListener('click', (evento) => {
    if (!evento.target.closest('.fila .producto')) return;
    tocarEnGrilla(evento, catalogo);
  });
}

export function armarVidriera(productos) {
  catalogo = productos;
  ponerFotos('.bloques button', CONFIG.vidriera.bloques);
  ponerFotos('.circulos button', CONFIG.vidriera.circulos);
  ponerFila('novedades', novedadesDe(productos));
  ponerFila('maquillaje', deMaquillaje());
}
