// detalle.js: la ventana de un producto: stock, color, cantidad y los botones de compra.

import { avisar } from './aviso.js';
import { agregarAlCarrito, comprarAhora } from './carrito-panel.js';
import { CANTIDAD_MAXIMA } from './carrito.js';
import { enlaceWhatsApp } from './contacto.js';
import { enPesos, nombreDeCategoria, nombreParaMostrar } from './formato.js';
import { colorElegido, stockDe, tieneColores } from './stock.js';
import { circuloDe, ponerImagen, ponerMarca } from './tarjeta.js';

const buscarId = (id) => document.getElementById(id);
const ventana = buscarId('detalle');
const agregar = buscarId('detalle-agregar');
const comprar = buscarId('detalle-comprar');
const consultar = buscarId('detalle-consultar');
const colores = buscarId('detalle-colores');

let producto = null;
let varianteId = null; // el color elegido
let cantidad = 1;
let espera;

function textoStock(stock) {
  if (stock === 0) return 'Sin stock';
  return stock === 1 ? '¡Última unidad!' : `Quedan ${stock} unidades`;
}

// Solo se nombran los medios que hoy están disponibles (ver el pie de la página).
function textoPagos() {
  const medios = [];
  if (!buscarId('franja-mp').hidden) medios.push('Mercado Pago');
  if (!buscarId('franja-whatsapp').hidden) medios.push('pedido coordinado por WhatsApp');
  return medios.length ? `Medios de pago: ${medios.join(' o ')}.` : '';
}

function restaurarBoton() {
  clearTimeout(espera);
  agregar.textContent = 'Agregar al carrito';
  buscarId('detalle-aviso').textContent = '';
}

// Todo lo que cambia al elegir un color o la cantidad.
function actualizar() {
  const color = colorElegido(producto, varianteId);
  // Sin elegir color todavía no se sabe el stock, salvo que no quede de ninguno.
  const stock = producto.stock === 0 ? 0 : stockDe(producto, varianteId);
  const sinStock = stock === 0;
  const maximo = Math.min(stock ?? 0, CANTIDAD_MAXIMA);
  cantidad = Math.min(Math.max(cantidad, 1), Math.max(maximo, 1));

  const aviso = buscarId('detalle-stock');
  aviso.textContent = stock === null ? 'Elegí un color' : textoStock(stock);
  aviso.dataset.estado = stock === null ? '' : sinStock ? 'sin' : stock === 1 ? 'ultima' : 'hay';
  buscarId('detalle-color-elegido').textContent = color ? `: ${nombreParaMostrar(color.nombre)}` : '';

  buscarId('detalle-cantidad').hidden = !maximo;
  buscarId('detalle-cantidad').dataset.maximo = maximo; // en celular, con 1 no se muestra
  buscarId('detalle-numero').textContent = cantidad;
  buscarId('detalle-restar').disabled = cantidad <= 1;
  buscarId('detalle-sumar').disabled = cantidad >= maximo;
  agregar.disabled = !maximo;
  comprar.disabled = !maximo;

  const nombre = color ? `${producto.nombre} - ${color.nombre}` : producto.nombre;
  const enlace = enlaceWhatsApp(`¡Hola! Quería consultar por ${nombre}.`);
  consultar.hidden = !enlace;
  consultar.classList.toggle('primero', sinStock); // sin stock, es lo que se puede hacer
  if (enlace) consultar.href = enlace;
}

function armarOpcion({ id, nombre, color, stock }) {
  const opcion = document.createElement('label');
  opcion.classList.toggle('agotado', stock === 0);

  const radio = document.createElement('input');
  radio.type = 'radio';
  radio.name = 'color-producto';
  radio.value = id;

  const texto = document.createElement('span');
  texto.textContent = nombreParaMostrar(nombre);

  opcion.append(radio, circuloDe(nombre, color), texto);
  if (stock === 0) {
    const lector = document.createElement('span');
    lector.className = 'solo-lector';
    lector.textContent = ', sin stock';
    opcion.append(lector);
  }
  return opcion;
}

export function abrirDetalle(elegido) {
  producto = elegido;
  varianteId = null;
  cantidad = 1;
  const nombre = nombreParaMostrar(producto.nombre);

  restaurarBoton();
  ponerImagen(buscarId('detalle-imagen'), producto, nombre);
  buscarId('detalle-categoria').textContent = nombreDeCategoria(producto.categoria);
  buscarId('detalle-nombre').textContent = nombre;
  ponerMarca(buscarId('detalle-marca'), producto);
  buscarId('detalle-pagos').textContent = textoPagos();
  buscarId('detalle-precio').textContent = enPesos(producto.precio);
  buscarId('detalle-descripcion').textContent = producto.descripcion ?? '';
  colores.hidden = !tieneColores(producto);
  buscarId('detalle-opciones').replaceChildren(...(producto.colores ?? []).map(armarOpcion));
  actualizar();
  ventana.showModal();
  ventana.querySelector('.detalle-cuerpo').scrollTop = 0;
}

export function iniciarDetalle() {
  buscarId('detalle-cerrar').addEventListener('click', () => ventana.close());
  ventana.addEventListener('click', (evento) => {
    // Tocó afuera. El fondo de la barra de botones también es "la ventana", pero está adentro.
    if (evento.target !== ventana) return;
    const { left, right, top, bottom } = ventana.getBoundingClientRect();
    const { clientX: x, clientY: y } = evento;
    if (x < left || x > right || y < top || y > bottom) ventana.close();
  });

  colores.addEventListener('change', ({ target }) => {
    varianteId = Number(target.value);
    cantidad = 1;
    restaurarBoton();
    actualizar();
  });
  buscarId('detalle-restar').addEventListener('click', () => { cantidad--; actualizar(); });
  buscarId('detalle-sumar').addEventListener('click', () => { cantidad++; actualizar(); });

  agregar.addEventListener('click', () => {
    const sumado = agregarAlCarrito(producto.id, varianteId, cantidad);
    const texto = sumado ? 'Agregado' : 'Ya tenés el máximo';
    avisar(`${sumado ? 'Agregado al carrito' : texto}: ${buscarId('detalle-nombre').textContent}`);
    restaurarBoton();
    agregar.textContent = texto;
    buscarId('detalle-aviso').textContent = `${texto}: ${buscarId('detalle-nombre').textContent}`;
    espera = setTimeout(restaurarBoton, 1500);
  });

  comprar.addEventListener('click', () => {
    ventana.close();
    comprarAhora(producto.id, varianteId, cantidad);
  });
}
