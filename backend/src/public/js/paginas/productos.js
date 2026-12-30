// productos.js: la página Productos. Guarda los datos, los vuelve a mostrar
// cuando cambian y conecta la tabla, el buscador, el filtro y los menús.

import * as api from '../servicios/api.js';
import { armarCsv, armarProductos, filtrarYOrdenar, formatearNumero } from '../logica/inventario.js';
import { mostrarError, mostrarExito, ocultarMensaje } from '../componentes/mensajes.js';
import { alternarDesplegable, cerrarDesplegable } from '../componentes/desplegable.js';
import { cerrarVentanas } from '../componentes/ventana.js';
import { iniciarNotificaciones, mostrarNotificaciones } from '../componentes/notificaciones.js';
import { mostrarCargando, mostrarElegidos, mostrarTabla, mostrarVacio } from '../componentes/tabla.js';
import {
  abrirAgregar, abrirAjustar, abrirDetalles, abrirDuplicar, abrirEditar, abrirEliminar, iniciarVentanas,
} from './productos-ventanas.js';
import { iniciarImportar } from './productos-importar.js';
import { abrirFoto, iniciarFoto } from './productos-foto.js';
import { abrirColores, iniciarColores } from './productos-colores.js';

const buscarId = (id) => document.getElementById(id);
const lista = buscarId('lista');
const buscar = buscarId('buscar');
const filtroEstado = buscarId('filtro-estado');
const orden = buscarId('orden');
const botonActualizar = buscarId('actualizar');
const menuAcciones = buscarId('menu-acciones');

let productos = null;        // null hasta que llega la primera lista
let visibles = [];           // los que pasan la búsqueda y el filtro
let elegidos = new Set();    // id de los productos tildados
let productoDelMenu = null;  // a qué producto pertenece el menú de los tres puntos
let ultimaCarga = 0;

const buscarProducto = (id) => productos?.find((p) => p.id === id);

// ---------- Traer los datos ----------

// Devuelve true si pudo cargar.
async function cargar() {
  const estaCarga = ++ultimaCarga;
  botonActualizar.disabled = true;
  if (!productos) {
    mostrarCargando(true);
    mostrarVacio('');
  }
  try {
    const [datos, stock] = await Promise.all([api.traerProductos(), api.traerStock()]);
    // Si mientras tanto se pidió otra más nueva, esta ya quedó vieja.
    if (estaCarga === ultimaCarga) {
      productos = armarProductos(datos, stock);
      mostrarNotificaciones(productos);
      mostrar();
    }
    return true;
  } catch (error) {
    if (!productos) {
      buscarId('resumen').textContent = '';
      mostrarVacio('No pudimos cargar los productos.');
    }
    mostrarError(error.message, { texto: 'Reintentar', alTocar: actualizar });
    return false;
  } finally {
    if (estaCarga === ultimaCarga) {
      mostrarCargando(false);
      botonActualizar.disabled = false;
    }
  }
}

// Cierra las ventanas para que se vea la lista.
async function actualizar() {
  cerrarVentanas();
  ocultarMensaje();
  if (await cargar()) mostrarExito('Lista actualizada.');
}

// Para que un producto nuevo no quede escondido.
function quitarFiltros() {
  buscar.value = '';
  filtroEstado.value = '';
}

// Después de guardar algo: cierra la ventana, vuelve a cargar y avisa cómo salió.
async function listo(texto, { mostrarTodos = false } = {}) {
  cerrarVentanas();
  if (mostrarTodos) quitarFiltros();
  if (await cargar()) mostrarExito(texto);
  else mostrarError(`${texto} Pero no pudimos actualizar la lista.`, { texto: 'Actualizar', alTocar: actualizar });
}

function avisarError(error) {
  mostrarError(error.message, error.dudoso ? { texto: 'Actualizar', alTocar: actualizar } : undefined);
}

// ---------- Mostrar ----------

function mostrar() {
  if (!productos) return;
  const [campo, sentido] = orden.value.split('-');
  visibles = filtrarYOrdenar(productos, { texto: buscar.value, estado: filtroEstado.value, campo, sentido });

  // Solo pueden estar tildados los que se ven.
  elegidos = new Set(visibles.map((p) => p.id).filter((id) => elegidos.has(id)));

  mostrarTabla(visibles, elegidos, { campo, sentido });
  mostrarEncabezado();

  if (visibles.length > 0) mostrarVacio('');
  else if (productos.length > 0) mostrarVacio('No hay productos que coincidan con la búsqueda o el filtro.');
  else mostrarVacio('Todavía no hay productos. Tocá "Agregar producto" para cargar el primero.');
}

function mostrarEncabezado() {
  const total = `${formatearNumero(productos.length)} ${productos.length === 1 ? 'producto' : 'productos'}`;
  buscarId('resumen').textContent =
    visibles.length === productos.length ? total : `${formatearNumero(visibles.length)} de ${total}`;
  buscarId('texto-filtro').textContent =
    filtroEstado.value ? filtroEstado.selectedOptions[0].textContent : 'Filtrar';
  buscarId('texto-exportar').textContent =
    elegidos.size > 0 ? `Exportar (${elegidos.size})` : 'Exportar';
  buscarId('exportar').disabled = visibles.length === 0;
}

// ---------- Tildar y exportar ----------

function elegir(id, elegido) {
  if (elegido) elegidos.add(id);
  else elegidos.delete(id);
  mostrarElegidos(elegidos);
  mostrarEncabezado();
}

// Descarga los tildados o, si no hay ninguno, todos los que se ven.
function exportar() {
  const paraExportar = elegidos.size > 0 ? visibles.filter((p) => elegidos.has(p.id)) : visibles;
  const direccion = URL.createObjectURL(new Blob([armarCsv(paraExportar)], { type: 'text/csv;charset=utf-8' }));
  const enlace = document.createElement('a');
  enlace.href = direccion;
  enlace.download = 'productos-dinas-cin.csv';
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(direccion), 1000);
  mostrarExito(`Se descargó la lista con ${paraExportar.length} ${paraExportar.length === 1 ? 'producto' : 'productos'}.`);
}

// ---------- Inicio ----------

const ACCIONES = {
  ver: abrirDetalles,
  editar: abrirEditar,
  foto: abrirFoto,
  ajustar: abrirAjustar,
  colores: abrirColores,
  duplicar: abrirDuplicar,
  eliminar: abrirEliminar,
};

export function iniciarProductos() {
  iniciarVentanas({ cargar, buscarProducto, listo, avisarError });
  iniciarImportar({ cargar, traerCargados: () => productos, mostrarTodos: quitarFiltros });
  iniciarFoto({ cargar, buscarProducto });
  iniciarColores({ cargar, buscarProducto, avisarError });
  iniciarNotificaciones((id) => abrirAjustar(buscarProducto(id)));

  buscar.addEventListener('input', mostrar);
  filtroEstado.addEventListener('change', mostrar);
  orden.addEventListener('change', mostrar);
  botonActualizar.addEventListener('click', actualizar);
  buscarId('exportar').addEventListener('click', exportar);
  buscarId('abrir-producto').addEventListener('click', abrirAgregar);

  const botonFiltro = buscarId('abrir-filtro');
  botonFiltro.addEventListener('click', () => alternarDesplegable(buscarId('panel-filtro'), botonFiltro));
  buscarId('limpiar-filtro').addEventListener('click', () => {
    filtroEstado.value = '';
    orden.value = 'nombre-asc';
    cerrarDesplegable();
    mostrar();
  });

  // Títulos de la tabla: el primer toque ordena; el segundo, da vuelta el orden.
  document.querySelector('thead').addEventListener('click', (evento) => {
    const campo = evento.target.closest('button')?.parentElement.dataset.orden;
    if (!campo) return;
    orden.value = orden.value === `${campo}-asc` ? `${campo}-desc` : `${campo}-asc`;
    mostrar();
  });

  buscarId('elegir-todos').addEventListener('change', (evento) => {
    elegidos = new Set(evento.target.checked ? visibles.map((p) => p.id) : []);
    mostrarElegidos(elegidos);
    mostrarEncabezado();
  });

  lista.addEventListener('change', (evento) => {
    elegir(Number(evento.target.closest('tr').dataset.id), evento.target.checked);
  });

  lista.addEventListener('click', (evento) => {
    const boton = evento.target.closest('button');
    if (!boton) return;
    const producto = buscarProducto(Number(boton.closest('tr').dataset.id));
    if (boton.matches('.nombre')) return abrirDetalles(producto);
    if (boton.matches('.miniatura')) return abrirFoto(producto);
    productoDelMenu = producto;
    alternarDesplegable(menuAcciones, boton);
  });

  menuAcciones.addEventListener('click', (evento) => {
    const accion = evento.target.closest('button')?.dataset.accion;
    if (!accion) return;
    cerrarDesplegable();
    ACCIONES[accion](productoDelMenu);
  });

  cargar();
}
