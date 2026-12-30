// pedido.js: qué pasa al tocar "Finalizar pedido".
//
// Hoy abre WhatsApp con la lista. Para usar Mercado Pago hay que reemplazar solo
// finalizarPedido(): mandar al backend el id y la cantidad de cada producto, y llevar
// a la persona al link de pago que devuelva. Los precios los tiene que calcular el
// backend desde la base: los que llegan del navegador se pueden modificar.

import { enlaceWhatsApp } from './contacto.js';
import { enPesos } from './formato.js';

// Sin número en config.js no hay a dónde mandar el pedido.
export const sePuedeFinalizar = () => enlaceWhatsApp('') !== null;

function armarMensaje(lineas, total) {
  const lista = lineas.map(({ nombre, color, precio, cantidad }) =>
    `• ${cantidad} x ${nombre}${color ? ` - ${color}` : ''} (${enPesos(precio)} c/u): ${enPesos(precio * cantidad)}`);
  return ['¡Hola! Quería hacer este pedido:', '', ...lista, '', `Total: ${enPesos(total)}`].join('\n');
}

// lineas: [{ id, varianteId, nombre, color, precio, cantidad }]
export function finalizarPedido(lineas, total) {
  const direccion = enlaceWhatsApp(armarMensaje(lineas, total));
  const ventana = window.open(direccion, '_blank');
  if (ventana) ventana.opener = null; // la página nueva no puede manejar la tienda
  else window.location.href = direccion; // el navegador no dejó abrir otra pestaña
}
