// tienda.js: el punto de entrada. Completa el aviso y el pie, maneja el menú del celular
// y pone en marcha el carrito y los productos.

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

mostrarEnlace('enlace-whatsapp', enlaceWhatsApp('¡Hola! Quería hacer una consulta.'));
for (const [red, { nombre, enlace }] of Object.entries(REDES)) {
  mostrarEnlace(`enlace-${red}`, enlace);
  buscarId(`usuario-${red}`).textContent = nombre;
}

// Sin ningún dato de contacto, tampoco tiene sentido la sección ni su lugar en el menú.
const hayContacto = Boolean(enlaceWhatsApp('') || Object.values(REDES).some(({ enlace }) => enlace));
buscarId('contacto').hidden = !hayContacto;
buscarId('menu-contacto').hidden = !hayContacto;

// ---------- Menú del celular ----------

const botonMenu = buscarId('abrir-menu');
const menu = buscarId('menu');

function abrirMenu(abierto) {
  menu.classList.toggle('abierto', abierto);
  botonMenu.setAttribute('aria-expanded', abierto);
}

botonMenu.addEventListener('click', () => abrirMenu(botonMenu.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', (evento) => {
  if (evento.target.closest('a')) abrirMenu(false);
});
document.addEventListener('keydown', ({ key }) => {
  if (key === 'Escape' && menu.classList.contains('abierto')) {
    abrirMenu(false);
    botonMenu.focus();
  }
});

// ---------- Carrito y productos ----------

iniciarCarrito(cargar); // el carrito también puede pedir que se reintente la carga
iniciarProductos();
