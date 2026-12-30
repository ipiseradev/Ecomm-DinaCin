// detalle.js: la ventana de un producto: stock, color, cantidad y los botones de compra.

import { avisar } from './aviso.js';
import { agregarAlCarrito } from './carrito-panel.js';
import { CANTIDAD_MAXIMA } from './carrito.js';
import { enlaceWhatsApp } from './contacto.js';
import { enPesos, nombreDeCategoria, nombreParaMostrar } from './formato.js';
import { colorElegido, stockDe, tieneColores } from './stock.js';
import { circuloDe, colorDe, ponerImagen } from './tarjeta.js';

const buscarId = (id) => document.getElementById(id);
const ventana = buscarId('detalle');
const agregar = buscarId('detalle-agregar');
const consultar = buscarId('detalle-consultar');
const colores = buscarId('detalle-colores');

let producto = null;
let varianteId = null; // el color elegido
let cantidad = 1;
let espera;

function textoStock(stock) {
  if (stock === 0) return 'Sin stock';
  return stock === 1 ? 'Última unidad' : `${stock} disponibles`;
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

  buscarId('detalle-numero').textContent = cantidad;
  buscarId('detalle-restar').disabled = cantidad <= 1;
  buscarId('detalle-sumar').disabled = cantidad >= maximo;
  agregar.disabled = !maximo;

  const nombre = color ? `${producto.nombre} - ${color.nombre}` : producto.nombre;
  const enlace = enlaceWhatsApp(`¡Hola! Quería consultar por ${nombre}.`);
  consultar.hidden = !enlace;
  if (enlace) consultar.href = enlace;
}

function armarOpcion({ id, nombre, color, stock }) {
  const opcion = document.createElement('label');
  opcion.classList.toggle('agotado', stock === 0);

  const radio = document.createElement('input');
  radio.type = 'radio';
  radio.name = 'color-producto';
  radio.value = id;

  // Se ve el cuadrado de color; el nombre queda para lectores de pantalla y al pasar el mouse.
  // Si no se sabe qué color es (por ejemplo, un diseño), se muestra escrito.
  const texto = document.createElement('span');
  texto.textContent = nombreParaMostrar(nombre);
  opcion.title = texto.textContent;
  const conocido = Boolean(color ?? colorDe(nombre));
  if (conocido) {
    texto.className = 'solo-lector';
    opcion.append(radio, circuloDe(nombre, color), texto);
  } else {
    texto.className = 'nombre-color';
    opcion.append(radio, texto);
  }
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
  const categoria = buscarId('detalle-categoria');
  categoria.textContent = nombreDeCategoria(producto.categoria);
  categoria.dataset.categoria = producto.categoria; // lleva a esa categoría, como el menú
  buscarId('detalle-ruta-nombre').textContent = nombre;
  buscarId('detalle-nombre').textContent = nombre;
  buscarId('detalle-precio').textContent = enPesos(producto.precio);
  buscarId('detalle-descripcion').textContent = producto.descripcion ?? '';
  buscarId('detalle-mas').hidden = !producto.descripcion?.trim();
  buscarId('detalle-mas').open = false;
  colores.hidden = !tieneColores(producto);
  buscarId('detalle-opciones').replaceChildren(...(producto.colores ?? []).map(armarOpcion));
  actualizar();
  ventana.showModal();
  ventana.querySelector('.detalle-cuerpo').scrollTop = 0;
}

export function iniciarDetalle() {
  buscarId('detalle-cerrar').addEventListener('click', () => ventana.close());
  // Los enlaces de la ruta cierran la ficha; productos.js hace el resto.
  for (const id of ['detalle-inicio', 'detalle-categoria']) buscarId(id).addEventListener('click', () => ventana.close());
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

}
