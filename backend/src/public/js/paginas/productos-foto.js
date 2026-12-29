// productos-foto.js: la ventana para poner, cambiar o quitar la foto de un producto.

import * as api from '../servicios/api.js';
import { abrirVentana } from '../componentes/ventana.js';
import { mostrarError, mostrarExito } from '../componentes/mensajes.js';

const TAMANO_MAXIMO = 12 * 1024 * 1024; // el mismo límite que el servidor

const buscarId = (id) => document.getElementById(id);
const ventana = buscarId('ventana-foto');
const archivo = buscarId('archivo-foto');
const elegir = buscarId('elegir-foto');
const quitar = buscarId('quitar-foto');
const cerrar = ventana.querySelector('.cancelar');
const vista = buscarId('vista-foto');
const sinFoto = buscarId('sin-foto');
const estado = buscarId('estado-foto');

let producto = null;
let ocupado = false;
let pagina; // lo que presta productos.js: { cargar, buscarProducto }

function dibujar() {
  const foto = producto.foto;
  vista.hidden = !foto;
  sinFoto.hidden = Boolean(foto);
  if (foto) {
    vista.src = foto;
    vista.alt = `Foto de ${producto.nombre}`;
  } else {
    vista.removeAttribute('src');
  }
  quitar.hidden = !foto;
  elegir.textContent = foto ? 'Cambiar foto' : 'Sacar o elegir foto';
}

export function abrirFoto(elegido) {
  producto = elegido;
  buscarId('nombre-foto').textContent = producto.nombre;
  estado.textContent = '';
  dibujar();
  abrirVentana(ventana);
}

// Mientras guarda no se puede tocar nada ni cerrar la ventana.
function fijar(si, texto = '') {
  ocupado = si;
  elegir.disabled = si;
  quitar.disabled = si;
  cerrar.disabled = si;
  estado.textContent = texto;
}

async function guardar(accion, mientras, listo) {
  if (ocupado) return;
  fijar(true, mientras);
  try {
    await accion();
  } catch (error) {
    fijar(false);
    return mostrarError(error.message);
  }
  if (await pagina.cargar()) producto = pagina.buscarProducto(producto.id) ?? producto;
  fijar(false);
  dibujar();
  mostrarExito(listo);
}

export function iniciarFoto(prestado) {
  pagina = prestado;
  elegir.addEventListener('click', () => archivo.click());
  archivo.addEventListener('change', () => {
    const [foto] = archivo.files;
    archivo.value = ''; // así se puede volver a elegir la misma
    if (!foto) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(foto.type)) {
      return mostrarError('Elegí una foto JPG, PNG o WebP.');
    }
    if (foto.size > TAMANO_MAXIMO) return mostrarError('La foto pesa demasiado (más de 12 MB).');
    guardar(() => api.subirFoto(producto.id, foto), 'Subiendo la foto…', 'Listo, se guardó la foto.');
  });
  quitar.addEventListener('click', () =>
    guardar(() => api.quitarFoto(producto.id), 'Quitando la foto…', 'Listo, se quitó la foto.'));
  ventana.addEventListener('cancel', (evento) => { if (ocupado) evento.preventDefault(); });
}
