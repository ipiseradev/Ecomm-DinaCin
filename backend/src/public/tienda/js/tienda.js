// tienda.js: el punto de entrada. Completa el aviso, la franja y el pie, y pone en marcha
// el carrito y los productos.

import { CONFIG } from './config.js';
import { REDES, enlaceWhatsApp } from './contacto.js';
import { iniciarCarrito } from './carrito-panel.js';
import { cargar, iniciarProductos } from './productos.js';

const buscarId = (id) => document.getElementById(id);

// ---------- Aviso ----------

const aviso = buscarId('aviso');
aviso.textContent = CONFIG.aviso;
aviso.hidden = CONFIG.aviso.trim() === '';

// ---------- Contacto ----------

function mostrarEnlace(id, direccion) {
  const enlace = buscarId(id);
  enlace.hidden = direccion === null;
  if (direccion) enlace.href = direccion;
}

const consulta = enlaceWhatsApp('¡Hola! Quería hacer una consulta.');
mostrarEnlace('enlace-whatsapp', consulta);
mostrarEnlace('consulta-whatsapp', consulta);
buscarId('franja-whatsapp').hidden = consulta === null;
for (const [red, { nombre, enlace }] of Object.entries(REDES)) {
  mostrarEnlace(`enlace-${red}`, enlace);
  buscarId(`usuario-${red}`).textContent = nombre;
}

// Sin ningún dato de contacto, tampoco tiene sentido la sección.
const hayContacto = Boolean(consulta || Object.values(REDES).some(({ enlace }) => enlace));
buscarId('contacto').hidden = !hayContacto;

// ---------- Carrito y productos ----------

iniciarCarrito(cargar); // el carrito también puede pedir que se reintente la carga
iniciarProductos();
