// tabla.js: dibuja la tabla de productos.
// Los datos se escriben siempre con textContent: así un nombre raro
// se muestra como texto y nunca se ejecuta como código.

import { formatearNumero, formatearPrecio } from '../logica/inventario.js';
import { copiarMolde, pintarEstado } from './estado.js';

const lista = document.getElementById('lista');
const elegirTodos = document.getElementById('elegir-todos');
const vacio = document.getElementById('vacio');

/** @param {import('../tipos.js').Producto[]} productos */
export function mostrarTabla(productos, elegidos, { campo, sentido }) {
  lista.replaceChildren(...productos.map(armarFila));
  mostrarElegidos(elegidos);

  for (const columna of document.querySelectorAll('th[data-orden]')) {
    if (columna.dataset.orden === campo) {
      columna.setAttribute('aria-sort', sentido === 'asc' ? 'ascending' : 'descending');
    } else {
      columna.removeAttribute('aria-sort');
    }
  }
}

function armarFila(producto) {
  const fila = copiarMolde('molde-fila');
  const poner = (clase, texto) => { fila.querySelector(clase).textContent = texto; };

  fila.dataset.id = producto.id;
  poner('.nombre', producto.nombre);

  // La miniatura abre la ventana de la foto. Sin foto, queda el dibujo genérico.
  const miniatura = fila.querySelector('.miniatura');
  miniatura.setAttribute('aria-label', `Foto de ${producto.nombre}`);
  if (producto.foto) {
    const foto = document.createElement('img');
    foto.alt = '';
    foto.loading = 'lazy';
    foto.addEventListener('error', () => foto.remove());
    foto.src = producto.foto;
    miniatura.append(foto);
  }
  poner('.col-variantes', producto.variantes.map((v) => v.nombre).join(', ') || '—');
  poner('.col-cantidad', formatearNumero(producto.cantidad));
  poner('.col-precio', formatearPrecio(producto.precio));
  pintarEstado(fila.querySelector('.estado'), producto.estado);
  fila.querySelector('input').setAttribute('aria-label', `Seleccionar ${producto.nombre}`);
  fila.querySelector('.abrir-acciones').setAttribute('aria-label', `Acciones de ${producto.nombre}`);
  return fila;
}

// Marca las filas elegidas sin volver a dibujar la tabla.
export function mostrarElegidos(elegidos) {
  for (const fila of lista.children) {
    const elegida = elegidos.has(Number(fila.dataset.id));
    fila.querySelector('input').checked = elegida;
    fila.classList.toggle('elegida', elegida);
  }
  const total = lista.children.length;
  elegirTodos.checked = total > 0 && elegidos.size === total;
  elegirTodos.indeterminate = elegidos.size > 0 && elegidos.size < total;
}

// Texto que aparece cuando no hay filas para mostrar.
export function mostrarVacio(texto) {
  vacio.textContent = texto;
  vacio.hidden = texto === '';
}

export function mostrarCargando(cargando) {
  document.getElementById('cargando').hidden = !cargando;
}
