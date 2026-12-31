// grilla.js: las tarjetas de la sección Tienda y su vista (lista, 3 o 4 columnas).
// Las filas de la portada (vidriera.js) usan estas mismas tarjetas.

import { avisar } from './aviso.js';
import { agregarAlCarrito, comprarAhora } from './carrito-panel.js';
import { enlaceWhatsApp } from './contacto.js';
import { abrirDetalle } from './detalle.js';
import { tieneColores } from './stock.js';
import { armarTarjeta } from './tarjeta.js';

const buscarId = (id) => document.getElementById(id);
const AGREGAR = 'Agregar al carrito';

export function armarEnGrilla(producto) {
  const tarjeta = armarTarjeta(producto);
  const nombre = tarjeta.querySelector('h3').textContent;

  // La lupa abre el detalle también con el teclado.
  tarjeta.querySelector('.imagen').append(buscarId('molde-lupa').content.cloneNode(true));
  tarjeta.querySelector('.lupa').setAttribute('aria-label', `Ver producto: ${nombre}`);

  if (producto.stock === 0) {
    const cartel = document.createElement('span');
    cartel.className = 'sin-stock';
    cartel.textContent = 'Sin stock';
    tarjeta.querySelector('.imagen').append(cartel);
  }

  // Sin stock no se ofrece comprar: queda solo "Consultar".
  const comprar = tarjeta.querySelector('.comprar');
  if (producto.stock === 0) comprar.remove();
  else comprar.setAttribute('aria-label', `Comprar ahora: ${nombre}`);

  let boton = tarjeta.querySelector('.ver');
  const consulta = producto.stock === 0 && enlaceWhatsApp(`¡Hola! Quería consultar por ${producto.nombre}.`);
  if (consulta) {
    const enlace = document.createElement('a');
    enlace.className = 'ver consultar';
    enlace.href = consulta;
    enlace.target = '_blank';
    enlace.rel = 'noopener';
    boton.replaceWith(enlace);
    boton = enlace;
  }
  let texto = AGREGAR;
  if (producto.stock === 0) texto = 'Consultar';
  else if (tieneColores(producto)) texto = 'Seleccionar opciones';
  boton.textContent = texto;
  boton.setAttribute('aria-label', `${texto}: ${nombre}`);
  return tarjeta;
}

// Devuelve false si el toque no era para esta tarjeta.
export function tocarEnGrilla(evento, productos) {
  const tocado = evento.target.closest('.comprar, .ver, .imagen, h3');
  if (!tocado || tocado.matches('.consultar')) return; // "Consultar" es un enlace: sigue solo
  const tarjeta = tocado.closest('.producto');
  const producto = productos.find((p) => p.id === Number(tarjeta.dataset.id));

  // Sin colores y con stock, los botones compran o agregan directo. Todo lo demás abre el detalle.
  if (!tocado.matches('.comprar, .ver') || tieneColores(producto) || producto.stock === 0) {
    abrirDetalle(producto);
    return;
  }
  if (tocado.matches('.comprar')) {
    comprarAhora(producto.id);
    return;
  }
  const sumado = agregarAlCarrito(producto.id);
  const texto = sumado ? 'Agregado' : 'Ya tenés el máximo';
  avisar(`${sumado ? 'Agregado al carrito' : texto}: ${tarjeta.querySelector('h3').textContent}`);
  tocado.textContent = texto;
  buscarId('grilla-aviso').textContent = `${texto}: ${tarjeta.querySelector('h3').textContent}`;
  clearTimeout(tocado.espera);
  tocado.espera = setTimeout(() => { tocado.textContent = AGREGAR; }, 1500);
}

export function iniciarVistas() {
  const grilla = buscarId('grilla');
  const botones = [...document.querySelectorAll('.vistas button')];
  const ancha = window.matchMedia('(min-width: 1100px)');

  // Sin elegir nada, la grilla se acomoda sola: 4 columnas en pantallas anchas y 3 en las demás.
  function marcar() {
    const vista = grilla.dataset.vista ?? (ancha.matches ? '4' : '3');
    for (const boton of botones) boton.setAttribute('aria-pressed', boton.dataset.vista === vista);
  }

  for (const boton of botones) {
    boton.addEventListener('click', () => {
      grilla.dataset.vista = boton.dataset.vista;
      marcar();
    });
  }
  ancha.addEventListener('change', marcar);
  marcar();
}
