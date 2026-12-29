// detalle.js: la ventana de un producto, con "Agregar al carrito" y "Comprar ahora".

import { agregarAlCarrito, comprarAhora } from './carrito-panel.js';
import { enPesos, nombreParaMostrar } from './formato.js';
import { coloresDe, ponerColores, ponerImagen } from './tarjeta.js';

const buscarId = (id) => document.getElementById(id);
const ventana = buscarId('detalle');
const agregar = buscarId('detalle-agregar');
let producto = null;
let espera;

function restaurarBoton() {
  clearTimeout(espera);
  agregar.textContent = 'Agregar al carrito';
  buscarId('detalle-aviso').textContent = '';
}

export function abrirDetalle(elegido) {
  producto = elegido;
  const nombre = nombreParaMostrar(producto.nombre);
  const colores = coloresDe(producto.variantes);

  restaurarBoton();
  ponerImagen(buscarId('detalle-imagen'), producto, nombre);
  buscarId('detalle-categoria').textContent = producto.categoria ?? '';
  buscarId('detalle-nombre').textContent = nombre;
  buscarId('detalle-precio').textContent = enPesos(producto.precio);
  ponerColores(buscarId('detalle-colores'), colores);
  buscarId('detalle-nombres-colores').textContent = colores.map((c) => c.nombre).join(' · ');
  // Sin stock cargado no se afirma que no hay: se puede consultar por WhatsApp.
  buscarId('detalle-stock').textContent = producto.disponible ? 'Disponible' : 'Consultar disponibilidad';
  buscarId('detalle-descripcion').textContent = producto.descripcion ?? '';
  ventana.showModal();
  ventana.scrollTop = 0;
}

export function iniciarDetalle() {
  buscarId('detalle-cerrar').addEventListener('click', () => ventana.close());
  ventana.addEventListener('click', (evento) => {
    if (evento.target === ventana) ventana.close(); // tocó afuera
  });

  agregar.addEventListener('click', () => {
    const texto = agregarAlCarrito(producto.id) ? 'Agregado' : 'Llegaste al máximo';
    restaurarBoton();
    agregar.textContent = texto;
    buscarId('detalle-aviso').textContent = `${texto}: ${buscarId('detalle-nombre').textContent}`;
    espera = setTimeout(restaurarBoton, 1500);
  });

  buscarId('detalle-comprar').addEventListener('click', () => {
    ventana.close();
    comprarAhora(producto.id);
  });
}
