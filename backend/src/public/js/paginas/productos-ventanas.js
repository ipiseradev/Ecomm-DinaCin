// productos-ventanas.js: agregar, editar, ver, ajustar stock y eliminar.

import * as api from '../servicios/api.js';
import {
  MAXIMO, estadoDeStock, formatearNumero, formatearPrecio, leerEntero,
} from '../logica/inventario.js';
import { mostrarError } from '../componentes/mensajes.js';
import { abrirVentana, alGuardar, cerrarVentanas } from '../componentes/ventana.js';
import { copiarMolde, pintarEstado } from '../componentes/estado.js';
import { abrirColores } from './productos-colores.js';

const buscarId = (id) => document.getElementById(id);
const formProducto = buscarId('form-producto');
const formEditar = buscarId('form-editar');
const formAjustar = buscarId('form-ajustar');
const formVariante = buscarId('form-variante');

/** @type {import('../tipos.js').Producto} el producto de la ventana abierta */
let producto = null;
let productoPendiente = null; // producto creado al que todavía le falta el stock
let esCopia = false;          // el formulario de agregar tiene datos de "Duplicar"
let pagina;                   // lo que presta productos.js: { cargar, buscarProducto, listo, avisarError }

const ERROR_PRECIO = 'El precio tiene que ser un número sin centavos, por ejemplo 15.000.';
const ERROR_CANTIDAD = 'La cantidad tiene que ser un número entero, por ejemplo 5.';

// ---------- Agregar y duplicar ----------

export function abrirAgregar() {
  if (esCopia && !productoPendiente) formProducto.reset();
  esCopia = false;
  abrirVentana(buscarId('ventana-producto'));
}

export function abrirDuplicar(original) {
  abrirVentana(buscarId('ventana-producto'));
  if (productoPendiente) {
    mostrarError('Primero terminá de cargar el stock de este producto. Después podés duplicar el otro.');
    return;
  }
  esCopia = true;
  formProducto.reset();
  const { nombre, precio, descripcion, categoria } = formProducto.elements;
  nombre.value = `${original.nombre} (copia)`.slice(0, nombre.maxLength);
  precio.value = formatearNumero(original.precio);
  descripcion.value = original.descripcion;
  categoria.value = original.categoria;
  nombre.select();
}

async function guardarNuevo(datos) {
  const precio = leerEntero(datos.precio);
  const stock = leerEntero(datos.stock);
  if (!datos.nombre) return mostrarError('Escribí el nombre del producto.');
  if (precio === null) return mostrarError(ERROR_PRECIO);
  if (stock === null) return mostrarError(ERROR_CANTIDAD);

  try {
    // Son dos pasos. Si el primero ya salió bien antes, no lo repetimos.
    const esReintento = productoPendiente !== null;
    productoPendiente ??= await api.crearProducto({
      nombre: datos.nombre, precio, descripcion: datos.descripcion || null, categoria: datos.categoria,
    });
    await guardarStockInicial(datos.variante, stock, esReintento);
  } catch (error) {
    if (productoPendiente && error.estado === 404) {
      productoPendiente = null;
      mostrarError('Ese producto ya no existe. Volvé a guardarlo.');
    } else if (productoPendiente) {
      mostrarError('El producto se creó, pero falta confirmar su stock. Tocá "Guardar producto" para reintentar: no se va a duplicar.');
    } else {
      pagina.avisarError(error);
    }
    return;
  } finally {
    // Si falta el stock, los datos quedan fijos hasta que se complete.
    fijarDatos(productoPendiente !== null);

  }

  productoPendiente = null;
  fijarDatos(false);
  formProducto.reset();
  await pagina.listo('Listo, se guardó el producto.', { mostrarTodos: true });
}

function fijarDatos(fijos) {
  for (const campo of formProducto.querySelectorAll('input, textarea')) campo.readOnly = fijos;
  formProducto.elements.categoria.disabled = fijos; // las listas no tienen readOnly
}

async function guardarStockInicial(variante, stock, esReintento) {
  try {
    await api.crearVariante(productoPendiente.id, variante, stock);
  } catch (error) {
    // En un reintento, "ya existe" quiere decir que la primera vez sí se había guardado.
    if (!(esReintento && error.estado === 409)) throw error;
  }
}

// ---------- Editar ----------

export function abrirEditar(elegido) {
  producto = elegido;
  const { nombre, precio, descripcion, categoria } = formEditar.elements;
  nombre.value = producto.nombre;
  precio.value = formatearNumero(producto.precio);
  descripcion.value = producto.descripcion;
  categoria.value = producto.categoria;
  abrirVentana(buscarId('ventana-editar'));
}

async function guardarEdicion(datos) {
  const precio = leerEntero(datos.precio);
  if (!datos.nombre) return mostrarError('Escribí el nombre del producto.');
  if (precio === null) return mostrarError(ERROR_PRECIO);

  try {
    await api.editarProducto(producto.id, {
      nombre: datos.nombre, precio, descripcion: datos.descripcion || null, categoria: datos.categoria,
    });
  } catch (error) {
    return pagina.avisarError(error);
  }
  await pagina.listo('Listo, se guardaron los cambios.');
}

// ---------- Ver detalles ----------

export function abrirDetalles(elegido) {
  producto = elegido;
  buscarId('detalle-nombre').textContent = producto.nombre;
  buscarId('detalle-descripcion').textContent = producto.descripcion || 'Sin descripción.';
  buscarId('detalle-precio').textContent = formatearPrecio(producto.precio);
  buscarId('detalle-cantidad').textContent = formatearNumero(producto.cantidad);
  pintarEstado(buscarId('detalle-estado'), producto.estado);

  const filas = producto.variantes.map((variante) => {
    const fila = copiarMolde('molde-variante');
    fila.querySelector('.variante-nombre').textContent = variante.nombre;
    fila.querySelector('strong').textContent = formatearNumero(variante.stock);
    pintarEstado(fila.querySelector('.estado'), estadoDeStock(variante.stock));
    return fila;
  });
  buscarId('detalle-variantes').replaceChildren(
    ...(filas.length > 0 ? filas : ['Todavía no tiene stock cargado.']),
  );
  abrirVentana(buscarId('ventana-detalles'));
}

// ---------- Ajustar stock: entradas y salidas ----------

export function abrirAjustar(elegido) {
  // Sin talles ni colores no hay nada para ajustar: primero hay que cargar el stock.
  if (elegido.variantes.length === 0) return abrirAgregarVariante(elegido);

  producto = elegido;
  formAjustar.reset();
  formAjustar.elements.cantidad.value = '1';
  document.querySelector('#ventana-ajustar .de-producto').textContent = producto.nombre;
  dibujarOpciones(producto.variantes[0].id);
  abrirVentana(buscarId('ventana-ajustar'));
}

function dibujarOpciones(elegida) {
  buscarId('opciones-variante').replaceChildren(...producto.variantes.map((variante) => {
    const opcion = copiarMolde('molde-opcion');
    const radio = opcion.querySelector('input');
    radio.value = variante.id;
    radio.defaultChecked = variante.id === elegida;
    opcion.querySelector('.opcion-nombre').textContent = variante.nombre;
    opcion.querySelector('.opcion-stock').textContent = `Hay ${formatearNumero(variante.stock)}`;
    return opcion;
  }));
  mostrarResultado();
}

// Calcula cómo queda el stock con lo que está escrito en el formulario.
function calcularAjuste() {
  const { variante: radios, tipo, cantidad } = formAjustar.elements;
  const variante = producto.variantes.find((v) => v.id === Number(radios.value));
  const unidades = leerEntero(cantidad.value);
  if (!variante || !unidades) return { variante, error: 'Escribí cuántas unidades, por ejemplo 5.' };

  const cambio = tipo.value === 'entrada' ? unidades : -unidades;
  const nuevo = variante.stock + cambio;
  if (nuevo < 0) return { variante, error: `No alcanza: hay ${formatearNumero(variante.stock)}.` };
  if (nuevo > MAXIMO) return { variante, error: 'Es una cantidad demasiado grande.' };
  return { variante, cambio, nuevo };
}

function mostrarResultado() {
  const { variante, nuevo, error } = calcularAjuste();
  buscarId('resultado-ajuste').textContent = error
    ?? `${variante.nombre}: pasa de ${formatearNumero(variante.stock)} a ${formatearNumero(nuevo)}.`;
}

async function guardarAjuste() {
  const { variante, cambio, error: problema } = calcularAjuste();
  if (problema) return mostrarError(problema);

  try {
    await api.cambiarStock(variante.id, cambio);
  } catch (error) {
    if (error.estado !== 400) return pagina.avisarError(error);
    // El stock cambió desde otro celular: traemos el número real.
    if (!await pagina.cargar()) return;
    const actual = pagina.buscarProducto(producto.id);
    if (!actual?.variantes.length) {
      cerrarVentanas();
      return mostrarError('Ese producto o talle ya no existe.');
    }
    producto = actual;
    dibujarOpciones(actual.variantes.some((v) => v.id === variante.id) ? variante.id : actual.variantes[0].id);
    return mostrarError('No se pudo cambiar: el stock ya era otro. Ahora ves la cantidad actualizada.');
  }
  await pagina.listo(cambio > 0 ? 'Listo, se registró la entrada.' : 'Listo, se registró la salida.');
}

// ---------- Agregar talle o color ----------

function abrirAgregarVariante(elegido) {
  const esPrimera = elegido.variantes.length === 0;
  producto = elegido;
  formVariante.reset();
  // El primero es opcional; los siguientes necesitan nombre para distinguirse.
  formVariante.elements.nombre.required = !esPrimera;
  buscarId('titulo-variante').textContent = esPrimera ? 'Cargar stock' : 'Agregar talle o color';
  buscarId('texto-nombre').textContent = esPrimera ? 'Talle o color (opcional)' : 'Talle o color';
  document.querySelector('#ventana-variante .de-producto').textContent = producto.nombre;
  abrirVentana(buscarId('ventana-variante'));
}

async function guardarVariante(datos) {
  const stock = leerEntero(datos.stock);
  if (formVariante.elements.nombre.required && !datos.nombre) return mostrarError('Escribí el talle o color.');
  if (stock === null) return mostrarError(ERROR_CANTIDAD);

  try {
    await api.crearVariante(producto.id, datos.nombre, stock);
  } catch (error) {
    if (error.estado === 409) return mostrarError('Ese talle o color ya está cargado en este producto.');
    return pagina.avisarError(error);
  }
  await pagina.listo('Listo, se guardó.');
}

// ---------- Eliminar ----------

export function abrirEliminar(elegido) {
  producto = elegido;
  const stock = producto.cantidad === 0
    ? '' : ` Tiene ${formatearNumero(producto.cantidad)} en stock, que también se borra.`;
  buscarId('texto-eliminar').textContent = `Se va a eliminar "${producto.nombre}".${stock} No se puede deshacer.`;
  abrirVentana(buscarId('ventana-eliminar'));
}

async function eliminar() {
  try {
    await api.eliminarProducto(producto.id);
  } catch (error) {
    // 404: ya lo habían eliminado, así que el resultado es el mismo.
    if (error.estado !== 404) return pagina.avisarError(error);
  }
  await pagina.listo('Listo, se eliminó el producto.');
}

// ---------- Inicio ----------

export function iniciarVentanas(prestado) {
  pagina = prestado;
  alGuardar(formProducto, guardarNuevo);
  alGuardar(formEditar, guardarEdicion);
  alGuardar(formAjustar, guardarAjuste);
  alGuardar(formVariante, guardarVariante);
  alGuardar(buscarId('form-eliminar'), eliminar);

  formAjustar.addEventListener('input', mostrarResultado);
  formAjustar.addEventListener('click', (evento) => {
    const paso = Number(evento.target.closest('[data-paso]')?.dataset.paso);
    if (!paso) return;
    const { cantidad } = formAjustar.elements;
    cantidad.value = Math.max(1, (leerEntero(cantidad.value) ?? 0) + paso);
    mostrarResultado();
  });
  buscarId('ajustar-agregar').addEventListener('click', () => abrirColores(producto));

  buscarId('ventana-detalles').addEventListener('click', (evento) => {
    const accion = evento.target.closest('[data-accion]')?.dataset.accion;
    if (accion === 'editar') abrirEditar(producto);
    if (accion === 'ajustar') abrirAjustar(producto);
  });
}
