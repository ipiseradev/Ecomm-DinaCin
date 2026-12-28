// pago-retorno.js: las páginas a las que vuelve el comprador desde Mercado Pago.
// Solo informan: el pago lo confirma el aviso que Mercado Pago le manda al servidor.

import { enlaceWhatsApp } from './contacto.js';
import { CLAVE_PEDIDO } from './pago.js';

const pedido = new URLSearchParams(location.search).get('pedido') ?? '';
const numero = /^[0-9a-f-]{36}$/.test(pedido) ? pedido.slice(0, 8).toUpperCase() : '';

const texto = document.getElementById('numero-pedido');
texto.textContent = `Tu número de pedido es ${numero}.`;
texto.hidden = numero === '';

const whatsapp = document.getElementById('consultar');
const direccion = enlaceWhatsApp(numero ? `¡Hola! Quería consultar por el pedido ${numero}.` : '¡Hola! Quería consultar por un pago.');
whatsapp.hidden = direccion === null;
if (direccion) whatsapp.href = direccion;

// El carrito se vacía solo si se vuelve del pago que se inició en este navegador.
if (document.body.dataset.vaciar !== undefined) {
  try {
    if (pedido && localStorage.getItem(CLAVE_PEDIDO) === pedido) {
      localStorage.removeItem('dinas-cin-carrito');
      localStorage.removeItem(CLAVE_PEDIDO);
    }
  } catch { /* no hay nada para hacer */ }
}
