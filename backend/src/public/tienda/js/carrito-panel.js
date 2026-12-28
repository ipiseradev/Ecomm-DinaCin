// carrito-panel.js: el carrito en pantalla. Dibuja el panel y el número del ícono,
// y escucha los botones. Los datos están en carrito.js.

import {
  CANTIDAD_MAXIMA, alCambiarEnOtraPestana, cambiarCantidad, cantidadDe, dejarSolo, quitar, verArticulos,
} from './carrito.js';
import { enPesos, nombreParaMostrar } from './formato.js';
import { actualizarPago, iniciarPago } from './pago.js';
import { finalizarPedido, sePuedeFinalizar } from './pedido.js';

const buscarId = (id) => document.getElementById(id);
const panel = buscarId('carrito');
const lista = buscarId('carrito-lista');
const estado = buscarId('carrito-estado');
const reintentar = buscarId('carrito-reintentar');

let catalogo = null; // Map de id -> producto. null: todavía no llegaron los productos
let fallo = false;
let sacados = 0; // productos que ya no existen

// Une lo guardado (id y cantidad) con el nombre y el precio actuales.
function armarLineas() {
  if (catalogo === null) return [];
  return verArticulos()
    .filter(({ id }) => catalogo.has(id))
    .map(({ id, cantidad }) => {
      const { nombre, precio } = catalogo.get(id);
      return { id, nombre, precio, cantidad };
    });
}

const sumarTotal = (lineas) => lineas.reduce((suma, { precio, cantidad }) => suma + precio * cantidad, 0);

// ---------- Dibujar ----------

function textoEstado(hayLineas) {
  if (catalogo === null && fallo) return 'No pudimos cargar los productos. Revisá tu conexión y probá de nuevo.';
  if (catalogo === null) return 'Cargando productos…';
  const aviso = sacados === 0 ? ''
    : sacados === 1 ? 'Sacamos un producto que ya no está disponible.'
      : `Sacamos ${sacados} productos que ya no están disponibles.`;
  return hayLineas ? aviso : `${aviso} Tu carrito está vacío.`.trim();
}

function dibujar() {
  const lineas = armarLineas();
  lista.replaceChildren(...lineas.map(armarLinea));
  buscarId('carrito-total').textContent = enPesos(sumarTotal(lineas));
  buscarId('carrito-resumen').hidden = lineas.length === 0;
  actualizarPago(lineas.length > 0);

  const texto = textoEstado(lineas.length > 0);
  estado.textContent = texto;
  estado.hidden = texto === '';
  reintentar.hidden = !(catalogo === null && fallo);

  // Hasta que lleguen los productos, el número sale de lo guardado.
  const unidades = (catalogo === null ? verArticulos() : lineas)
    .reduce((suma, { cantidad }) => suma + cantidad, 0);
  const numero = buscarId('carrito-unidades');
  numero.textContent = unidades;
  numero.hidden = unidades === 0;
  const etiqueta = `Carrito, ${unidades} ${unidades === 1 ? 'unidad' : 'unidades'}`;
  buscarId('abrir-carrito').setAttribute('aria-label', etiqueta);

  const flotante = buscarId('carrito-flotante');
  buscarId('flotante-unidades').textContent = unidades;
  flotante.setAttribute('aria-label', etiqueta);
  flotante.hidden = unidades === 0;
}

function armarLinea({ id, nombre: original, precio, cantidad }) {
  const nombre = nombreParaMostrar(original); // el pedido por WhatsApp usa el original
  const linea = buscarId('molde-linea').content.cloneNode(true).firstElementChild;
  linea.dataset.id = id;
  linea.querySelector('h3').textContent = nombre;
  linea.querySelector('.linea-precio').textContent = `${enPesos(precio)} c/u`;
  linea.querySelector('.cantidad').textContent = cantidad;
  linea.querySelector('.subtotal').textContent = enPesos(precio * cantidad);

  const nombrar = (accion, texto) => {
    const boton = linea.querySelector(`[data-accion=${accion}]`);
    boton.setAttribute('aria-label', `${texto} ${nombre}`);
    return boton;
  };
  nombrar('quitar', 'Quitar');
  nombrar('restar', 'Restar una unidad de').disabled = cantidad === 1;
  nombrar('sumar', 'Sumar una unidad de').disabled = cantidad === CANTIDAD_MAXIMA;
  return linea;
}

// ---------- Botones del panel ----------

function tocarLinea(evento) {
  const boton = evento.target.closest('button');
  if (!boton) return;
  const id = Number(boton.closest('li').dataset.id);
  const { accion } = boton.dataset;

  if (accion === 'quitar') quitar(id);
  else cambiarCantidad(id, cantidadDe(id) + (accion === 'sumar' ? 1 : -1));
  dibujar();

  // Al redibujar se pierde el foco: se lo devuelve para quien usa el teclado.
  const linea = lista.querySelector(`[data-id="${id}"]`);
  const siguiente = linea?.querySelector(`[data-accion=${accion}]:enabled`)
    ?? linea?.querySelector('.cantidades button:enabled')
    ?? buscarId('cerrar-carrito');
  siguiente.focus();
}

function abrir() {
  dibujar();
  if (!panel.open) panel.showModal();
}

// ---------- Lo que usan los demás archivos ----------

// Devuelve false si ya estaba en la cantidad máxima.
export function agregarAlCarrito(id) {
  const habia = cantidadDe(id);
  cambiarCantidad(id, habia + 1);
  dibujar();
  return cantidadDe(id) > habia;
}

export function comprarAhora(id) {
  if (cantidadDe(id) === 0) cambiarCantidad(id, 1);
  abrir();
}

// Llegaron los productos: se actualizan los precios y se saca lo que ya no existe.
export function usarCatalogo(productos) {
  catalogo = new Map(productos.map((producto) => [producto.id, producto]));
  sacados = dejarSolo(new Set(catalogo.keys()));
  dibujar();
}

export function avisarCarga(huboFalla) {
  fallo = huboFalla;
  dibujar();
}

export function iniciarCarrito(volverACargar) {
  buscarId('abrir-carrito').addEventListener('click', abrir);
  buscarId('carrito-flotante').addEventListener('click', abrir);
  buscarId('cerrar-carrito').addEventListener('click', () => panel.close());
  buscarId('seguir-comprando').addEventListener('click', () => panel.close());
  panel.addEventListener('click', (evento) => {
    if (evento.target === panel) panel.close(); // tocó afuera del panel
  });
  panel.addEventListener('close', () => {
    sacados = 0; // el aviso se muestra una sola vez
    // Si se abrió con el botón flotante y el carrito quedó vacío, ese botón ya no está.
    requestAnimationFrame(() => {
      if (document.activeElement === document.body) buscarId('abrir-carrito').focus({ preventScroll: true });
    });
  });

  lista.addEventListener('click', tocarLinea);
  reintentar.addEventListener('click', volverACargar);

  const finalizar = buscarId('finalizar');
  finalizar.hidden = !sePuedeFinalizar();
  buscarId('nota-pedido').hidden = !sePuedeFinalizar();
  finalizar.addEventListener('click', () => {
    const lineas = armarLineas();
    if (lineas.length > 0) finalizarPedido(lineas, sumarTotal(lineas)); // no vacía el carrito
  });

  iniciarPago(armarLineas);
  alCambiarEnOtraPestana(dibujar);
  dibujar();
}
