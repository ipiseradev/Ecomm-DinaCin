// tienda.js: el punto de entrada. Completa los datos de contacto, maneja el encabezado y el menú
// y pone en marcha el carrito y los productos.

import { REDES, enlaceWhatsApp } from './contacto.js';
import { iniciarCarrito } from './carrito-panel.js';
import { CONFIG } from './config.js';
import { cargar, iniciarProductos } from './productos.js';

const buscarId = (id) => document.getElementById(id);

// ---------- Contacto ----------

function mostrarEnlace(id, direccion) {
  const enlace = buscarId(id);
  enlace.hidden = direccion === null;
  if (direccion) enlace.href = direccion;
}

const consulta = enlaceWhatsApp('¡Hola! Quería hacer una consulta.');
mostrarEnlace('enlace-whatsapp', consulta);
mostrarEnlace('menu-whatsapp', consulta);
// El número como se lee: +54 9 11 1234 5678.
buscarId('numero-whatsapp').textContent = CONFIG.whatsapp.replace(/\D/g, '').replace(/^(54)(9)(11)(\d{4})(\d{4})$/, '+$1 $2 $3 $4 $5');
mostrarEnlace('menu-instagram', REDES.instagram.enlace);
buscarId('franja-whatsapp').hidden = consulta === null;
for (const [red, { nombre, enlace }] of Object.entries(REDES)) {
  mostrarEnlace(`enlace-${red}`, enlace);
  buscarId(`usuario-${red}`).textContent = nombre;
}

// Sin ningún dato de contacto, tampoco tiene sentido la sección.
const hayContacto = Boolean(consulta || Object.values(REDES).some(({ enlace }) => enlace));
buscarId('contacto').hidden = !hayContacto;

// ---------- Encabezado fijo ----------

const cabecera = buscarId('cabecera');
let altoCompleto = cabecera.offsetHeight;

function compactar() {
  // Dos límites distintos, para que no parpadee cerca del borde.
  const limite = document.documentElement.classList.contains('compacto') ? 10 : 60;
  document.documentElement.classList.toggle('compacto', window.scrollY > limite);
}

// Lo que se achica se repone como margen: así la página de abajo no salta.
new ResizeObserver(() => {
  const compacto = document.documentElement.classList.contains('compacto');
  if (!compacto) altoCompleto = cabecera.offsetHeight;
  cabecera.style.marginBottom = `${Math.max(0, altoCompleto - cabecera.offsetHeight)}px`;
}).observe(cabecera);
window.addEventListener('scroll', compactar, { passive: true });
compactar();

// ---------- Menú del celular ----------

const botonMenu = buscarId('abrir-menu');
const menu = buscarId('menu-celular');

function abrirMenu(abierto) {
  menu.classList.toggle('abierto', abierto);
  botonMenu.setAttribute('aria-expanded', abierto);
}

botonMenu.addEventListener('click', () => abrirMenu(botonMenu.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', (evento) => {
  if (evento.target.closest('a, button')) abrirMenu(false);
});
document.addEventListener('click', ({ target }) => {
  if (!cabecera.contains(target)) abrirMenu(false); // tocó afuera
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
