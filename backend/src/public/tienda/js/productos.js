// productos.js: trae los productos y arma la grilla: buscador, filtros, orden y "cargar más".

import { traerProductos } from './api.js';
import { avisarCarga, usarCatalogo } from './carrito-panel.js';
import { iniciarDetalle } from './detalle.js';
import { armarFiltros, categoriaElegida, contarResultados, elegirCategoria, iniciarFiltros, limpiarFiltros, pasaLosFiltros } from './filtros.js';
import { nombreDeCategoria, simplificar } from './formato.js';
import { armarEnGrilla, iniciarVistas, tocarEnGrilla } from './grilla.js';
import { armarVidriera, iniciarVidriera } from './vidriera.js';

let porTanda = 12; // se cambia con "Mostrar"

const buscarId = (id) => document.getElementById(id);
const grilla = buscarId('grilla');
const buscar = buscarId('buscar');
const orden = buscarId('orden');
const estado = buscarId('estado');
const reintentar = buscarId('reintentar');
const cargarMas = buscarId('cargar-mas');

let productos = [];
let visibles = []; // los que pasan la búsqueda y los filtros, ya ordenados
let explorando = window.location.hash === '#productos'; // true: se ve el catálogo

// La portada o el catálogo: con algo escrito en el buscador siempre es el catálogo.
function ubicar() {
  document.body.classList.toggle('en-catalogo', explorando || buscar.value.trim() !== '');
}

// ---------- Filtrar y ordenar ----------

const porNombre = (a, b) => a.nombre.localeCompare(b.nombre, 'es', { numeric: true });

const ORDENES = {
  nombre: porNombre,
  'menor-precio': (a, b) => a.precio - b.precio || porNombre(a, b),
  'mayor-precio': (a, b) => b.precio - a.precio || porNombre(a, b),
  // Primero los que tienen stock. El número (id) crece con cada producto que se carga.
  recientes: (a, b) => Number(b.disponible) - Number(a.disponible) || b.id - a.id,
};

function mostrar() {
  // Cada palabra se busca por separado: "rojo labial" encuentra "Labial mate rojo".
  const palabras = simplificar(buscar.value).split(/\s+/);
  const buscando = palabras[0] !== '';
  visibles = productos
    .filter(pasaLosFiltros)
    .filter(({ nombre }) => palabras.every((palabra) => simplificar(nombre).includes(palabra)))
    .sort(ORDENES[orden.value]);

  grilla.replaceChildren();
  agregarTanda();
  contarResultados(visibles.length);
  ubicar();

  const categoria = categoriaElegida();
  buscarId('ver-todo').hidden = productos.length === 0 || visibles.length > 0;
  if (productos.length === 0) estado.textContent = 'Todavía no hay productos para mostrar.';
  else if (visibles.length === 0 && buscando) {
    estado.textContent = `No encontramos productos con "${buscar.value.trim()}".`;
  } else if (visibles.length === 0) {
    estado.textContent = categoria ? `No hay productos en ${nombreDeCategoria(categoria)} con esos filtros.` : 'No hay productos con esos filtros.';
  } else estado.textContent = `${visibles.length} ${visibles.length === 1 ? 'producto' : 'productos'}`;
}

function agregarTanda() {
  const desde = grilla.children.length;
  const nuevas = visibles.slice(desde, desde + porTanda).map(armarEnGrilla);
  grilla.append(...nuevas);
  cargarMas.hidden = grilla.children.length >= visibles.length;
  return nuevas[0];
}

// ---------- Traer los productos ----------

export async function cargar() {
  estado.textContent = 'Cargando productos…';
  reintentar.hidden = true;
  buscarId('portada-error').hidden = true;
  document.body.classList.add('cargando-catalogo');
  grilla.classList.add('cargando');
  avisarCarga(false);
  try {
    productos = await traerProductos();
    buscar.disabled = false;
    orden.disabled = false;
    usarCatalogo(productos);
    armarVidriera(productos);
    armarFiltros(productos);
    mostrar();
  } catch {
    estado.textContent = 'No pudimos cargar los productos. Revisá tu conexión y probá de nuevo.';
    reintentar.hidden = false;
    buscarId('portada-error').hidden = false;
    avisarCarga(true);
  } finally {
    grilla.classList.remove('cargando');
    document.body.classList.remove('cargando-catalogo');
  }
}

export function iniciarProductos() {
  const actualizar = () => { if (productos.length > 0) mostrar(); };
  buscar.addEventListener('input', () => {
    const estaba = document.body.classList.contains('en-catalogo');
    ubicar();
    actualizar();
    if (!estaba) window.scrollTo(0, 0); // la portada se escondió: los resultados, desde arriba
  });
  orden.addEventListener('change', actualizar);
  iniciarFiltros(actualizar);
  iniciarDetalle();
  reintentar.addEventListener('click', cargar);
  buscarId('portada-reintentar').addEventListener('click', cargar);
  iniciarVidriera();

  // Entrar al catálogo deja una marca en el historial, para que "atrás" vuelva a la portada.
  function explorar() {
    explorando = true;
    if (window.location.hash !== '#productos') window.history.pushState(null, '', '#productos');
    ubicar();
  }

  // Accesos, menú y rubros llevan a una categoría; las marcas, a una búsqueda.
  document.addEventListener('click', (evento) => {
    const acceso = evento.target.closest('button[data-categoria], [data-marca]');
    if (!acceso) return;
    const { categoria = '', marca = '', orden: pedido = 'nombre' } = acceso.dataset;
    buscar.value = marca;
    orden.value = pedido;
    elegirCategoria(categoria);
    explorar();
    actualizar();
    buscarId('productos').scrollIntoView();
  });

  function volverALaPortada() {
    explorando = false;
    buscar.value = '';
    orden.value = 'nombre';
    limpiarFiltros();
    ubicar();
    actualizar();
  }
  window.addEventListener('popstate', () => {
    if (window.location.hash !== '#productos') volverALaPortada();
    else { explorando = true; ubicar(); }
  });
  grilla.addEventListener('click', (evento) => tocarEnGrilla(evento, productos));
  iniciarVistas();
  document.querySelector('.mostrar').addEventListener('click', ({ target }) => {
    const boton = target.closest('[data-mostrar]');
    if (!boton) return;
    porTanda = Number(boton.dataset.mostrar);
    for (const otro of boton.parentElement.querySelectorAll('button')) {
      otro.setAttribute('aria-pressed', otro === boton);
    }
    actualizar();
  });
  cargarMas.addEventListener('click', () => {
    // El foco pasa al primero de los nuevos, para seguir desde ahí con el teclado.
    agregarTanda()?.querySelector('.acciones :is(button, a)').focus({ preventScroll: true });
  });

  // Enter o "buscar" en el teclado del celular: guarda el teclado y muestra los resultados.
  buscar.form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    buscar.blur();
    explorar();
    actualizar();
    buscarId('productos').scrollIntoView();
  });

  // "Inicio" y el logo vuelven a la portada, sin búsqueda ni filtros.
  for (const enlace of document.querySelectorAll('a[href="#inicio"]')) {
    enlace.addEventListener('click', volverALaPortada);
  }

  ubicar();
  cargar();
}
