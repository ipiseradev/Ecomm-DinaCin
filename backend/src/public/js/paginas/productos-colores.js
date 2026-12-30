// productos-colores.js: la ventana "Colores y stock". Cada color se guarda y se quita por
// separado, y el total del producto es la suma.

import * as api from '../servicios/api.js';
import { colorDe } from '../../tienda/js/tarjeta.js'; // el mismo color que ve la tienda
import { formatearNumero, leerEntero, simplificar } from '../logica/inventario.js';
import { mostrarError, mostrarExito, ocultarMensaje } from '../componentes/mensajes.js';
import { abrirVentana, alGuardar } from '../componentes/ventana.js';

const SIN_ELEGIR = '#cccccc'; // lo que muestra el selector cuando el color es automático
const ERROR_CANTIDAD = 'La cantidad tiene que ser un número entero, por ejemplo 5.';

const buscarId = (id) => document.getElementById(id);
const lista = buscarId('lista-colores');
const formNuevo = buscarId('form-color-nuevo');

/** @type {import('../tipos.js').Producto} */
let producto = null;
let pagina; // { cargar, buscarProducto, avisarError }

// El color del circulito solo se guarda si se eligió a mano; si no, la tienda lo saca del nombre.
function colorElegido(form) {
  const campo = form.elements.color;
  return campo.dataset.elegido === 'si' ? campo.value : null;
}

function ponerColor(campo, color, nombre = '') {
  campo.value = color ?? colorDe(nombre) ?? SIN_ELEGIR;
  campo.dataset.elegido = color ? 'si' : '';
}

const quedaSinNombre = () => producto.variantes.find((v) => v.sinNombre);
const tieneColores = () => producto.variantes.some((v) => !v.sinNombre);

function armarFila(variante) {
  const form = buscarId('molde-color').content.cloneNode(true).firstElementChild;
  form.dataset.id = variante.id;
  const { nombre, stock, color } = form.elements;
  nombre.value = variante.sinNombre ? '' : variante.nombre;
  stock.value = formatearNumero(variante.stock);
  ponerColor(color, variante.color, nombre.value);
  alGuardar(form, () => guardar(form, variante));
  return form;
}

// escrito: lo que se estaba editando en otras filas, para no perderlo al volver a dibujar.
function dibujar(escrito = new Map()) {
  const filas = producto.variantes.map((variante) => {
    const form = armarFila(variante);
    const antes = escrito.get(variante.id);
    if (antes) {
      form.elements.nombre.value = antes.nombre;
      form.elements.stock.value = antes.stock;
      if (antes.color) ponerColor(form.elements.color, antes.color);
    }
    const item = document.createElement('li');
    item.append(form);
    return item;
  });
  lista.replaceChildren(...filas);

  const unico = quedaSinNombre();
  buscarId('ayuda-colores').textContent = unico && unico.stock > 0
    ? `Hay ${formatearNumero(unico.stock)} sin color. Para sumar colores, primero escribí de qué color son esas y tocá "Guardar".`
    : 'Cada color tiene su propio stock. En la tienda hay que elegir uno antes de comprar.';
  buscarId('total-colores').textContent = `Total: ${formatearNumero(producto.cantidad)}`;
}

// Lo escrito en las filas que todavía no se guardaron.
function leerCambios(salvo) {
  const escrito = new Map();
  for (const form of lista.querySelectorAll('form')) {
    const id = Number(form.dataset.id);
    const variante = producto.variantes.find((v) => v.id === id);
    const nombre = form.elements.nombre.value;
    const stock = form.elements.stock.value;
    const color = colorElegido(form);
    const igual = nombre === (variante.sinNombre ? '' : variante.nombre)
      && stock === formatearNumero(variante.stock) && color === variante.color;
    if (id !== salvo && !igual) escrito.set(id, { nombre, stock, color });
  }
  return escrito;
}

async function refrescar(escrito) {
  if (!await pagina.cargar()) return false;
  const actual = pagina.buscarProducto(producto.id);
  if (!actual) {
    buscarId('ventana-colores').close();
    mostrarError('Ese producto ya no existe.');
    return false;
  }
  producto = actual;
  dibujar(escrito);
  return true;
}

const repetido = (nombre, propio) => producto.variantes
  .some((v) => v.id !== propio && simplificar(v.nombre) === simplificar(nombre));

async function guardar(form, variante) {
  const nombre = form.elements.nombre.value.trim();
  const stock = leerEntero(form.elements.stock.value);
  if (!nombre && !variante.sinNombre) return mostrarError('Escribí el nombre del color.');
  if (nombre && repetido(nombre, variante.id)) return mostrarError('Ese color ya está cargado en este producto.');
  if (stock === null) return mostrarError(ERROR_CANTIDAD);

  const escrito = leerCambios(variante.id);
  try {
    await api.editarVariante(variante.id, {
      nombre, stock, stockAnterior: variante.stock, color: colorElegido(form),
    });
  } catch (error) {
    if (error.estado === 412 || error.estado === 404) {
      if (await refrescar(escrito)) mostrarError('No se guardó: el stock cambió mientras editabas. Ahora ves la cantidad actual.');
      return;
    }
    return pagina.avisarError(error);
  }
  if (await refrescar(escrito)) mostrarExito('Listo, se guardó.');
}

async function agregar(datos) {
  const nombre = datos.nombre;
  const stock = leerEntero(datos.stock);
  if (!nombre) return mostrarError('Escribí el nombre del color.');
  if (repetido(nombre)) return mostrarError('Ese color ya está cargado en este producto.');
  if (stock === null) return mostrarError(ERROR_CANTIDAD);

  const unico = quedaSinNombre();
  if (unico && unico.stock > 0 && !tieneColores()) {
    return mostrarError(`Primero poné el color de las ${formatearNumero(unico.stock)} unidades que ya tenés.`);
  }

  const escrito = leerCambios();
  try {
    await api.crearVariante(producto.id, nombre, stock, colorElegido(formNuevo));
    // El lugar vacío que había para el stock sin color ya no hace falta.
    if (unico && unico.stock === 0) await api.quitarVariante(unico.id);
  } catch (error) {
    if (error.estado === 409) return mostrarError('Ese color ya está cargado en este producto.');
    return pagina.avisarError(error);
  }
  formNuevo.reset();
  ponerColor(formNuevo.elements.color, null);
  if (await refrescar(escrito)) mostrarExito('Listo, se agregó el color.');
}

// Se quita en dos toques, para que no pase sin querer.
async function quitar(boton) {
  if (boton.dataset.seguro !== 'si') {
    boton.dataset.seguro = 'si';
    boton.textContent = '¿Quitar?';
    setTimeout(() => { boton.dataset.seguro = ''; boton.textContent = 'Quitar'; }, 4000);
    return;
  }
  const id = Number(boton.closest('form').dataset.id);
  const escrito = leerCambios(id);
  boton.disabled = true;
  ocultarMensaje();
  try {
    await api.quitarVariante(id);
  } catch (error) {
    if (error.estado !== 404) { // 404: ya lo habían quitado
      boton.disabled = false;
      return pagina.avisarError(error);
    }
  }
  if (await refrescar(escrito)) mostrarExito('Listo, se quitó.');
}

export function abrirColores(elegido) {
  producto = elegido;
  buscarId('nombre-colores').textContent = producto.nombre;
  formNuevo.reset();
  ponerColor(formNuevo.elements.color, null);
  dibujar();
  abrirVentana(buscarId('ventana-colores'));
}

export function iniciarColores(prestado) {
  pagina = prestado;
  alGuardar(formNuevo, agregar);
  const ventana = buscarId('ventana-colores');
  ventana.addEventListener('input', ({ target }) => {
    if (target.name === 'color') target.dataset.elegido = 'si';
    const campo = target.form?.elements.color;
    if (target.name === 'nombre' && campo.dataset.elegido !== 'si') ponerColor(campo, null, target.value);
  });
  lista.addEventListener('click', (evento) => {
    const boton = evento.target.closest('.quitar-color');
    if (boton) quitar(boton);
  });
}
