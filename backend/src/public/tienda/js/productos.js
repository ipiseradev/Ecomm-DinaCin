// productos.js: la grilla de productos, las categorías, el buscador y el orden.
// Los datos se escriben siempre con textContent: así un nombre raro
// se muestra como texto y nunca se ejecuta como código.

import { traerProductos } from './api.js';
import { agregarAlCarrito, avisarCarga, comprarAhora, usarCatalogo } from './carrito-panel.js';
import { enPesos, nombreParaMostrar } from './formato.js';

const buscarId = (id) => document.getElementById(id);
const grilla = buscarId('grilla');
const buscar = buscarId('buscar');
const orden = buscarId('orden');
const categorias = buscarId('categorias');
const estado = buscarId('estado');
const reintentar = buscarId('reintentar');

let productos = [];
let categoria = ''; // vacía: se ven todos, también los que no tienen categoría

// ---------- Filtrar y ordenar ----------

// Pasa a minúsculas y saca las tildes: "Básica" y "basica" quedan iguales.
const simplificar = (texto) =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

const porNombre = (a, b) => a.nombre.localeCompare(b.nombre, 'es', { numeric: true });

const ORDENES = {
  nombre: porNombre,
  'menor-precio': (a, b) => a.precio - b.precio || porNombre(a, b),
  'mayor-precio': (a, b) => b.precio - a.precio || porNombre(a, b),
};

function mostrar() {
  // Cada palabra se busca por separado: "rojo labial" encuentra "Labial mate rojo".
  const palabras = simplificar(buscar.value).split(/\s+/);
  const buscando = palabras[0] !== '';
  const visibles = productos
    .filter((producto) => categoria === '' || producto.categoria === categoria)
    .filter(({ nombre }) => palabras.every((palabra) => simplificar(nombre).includes(palabra)))
    .sort(ORDENES[orden.value]);

  grilla.replaceChildren(...visibles.map(armarTarjeta));
  buscarId('portada').hidden = buscando; // así los resultados quedan a la vista

  if (productos.length === 0) estado.textContent = 'Todavía no hay productos para mostrar.';
  else if (visibles.length === 0 && buscando) {
    estado.textContent = `No encontramos productos con "${buscar.value.trim()}"${categoria && ` en ${categoria}`}.`;
  } else if (visibles.length === 0) estado.textContent = `Todavía no hay productos en ${categoria}.`;
  else estado.textContent = `${visibles.length} ${visibles.length === 1 ? 'producto' : 'productos'}`;
}

function elegirCategoria(elegida) {
  categoria = elegida;
  for (const boton of categorias.children) {
    const activa = boton.dataset.categoria === categoria;
    boton.setAttribute('aria-pressed', activa);
    // En celular la fila se desliza: la elegida queda al centro, sin mover la página.
    if (activa) categorias.scrollTo({ left: boton.offsetLeft - (categorias.clientWidth - boton.offsetWidth) / 2 });
  }
  if (productos.length > 0) mostrar();
}

// La foto es opcional: hoy el backend no manda ninguna. Cuando mande "imagen" (la dirección
// de la foto), se muestra sola. Si no carga, queda el dibujo de la categoría.
function ponerFoto(marco, direccion, nombre) {
  const foto = document.createElement('img');
  foto.alt = nombre;
  foto.loading = 'lazy';
  foto.addEventListener('error', () => foto.remove());
  foto.src = direccion;
  marco.append(foto);
}

function armarTarjeta({ id, nombre: original, precio, categoria: suya, imagen }) {
  const tarjeta = buscarId('molde-producto').content.cloneNode(true).firstElementChild;
  const nombre = nombreParaMostrar(original);
  tarjeta.dataset.id = id;
  const titulo = tarjeta.querySelector('h3');
  titulo.textContent = nombre;
  titulo.title = nombre; // si no entra en dos líneas, se ve entero al pasar el mouse
  const dibujo = suya ? simplificar(suya).replaceAll(' ', '-') : 'otros';
  if (document.getElementById(`cat-${dibujo}`)) {
    tarjeta.querySelector('.imagen use').setAttribute('href', `#cat-${dibujo}`);
  }
  if (imagen) ponerFoto(tarjeta.querySelector('.imagen'), imagen, nombre);
  tarjeta.querySelector('.precio').textContent = enPesos(precio);
  tarjeta.querySelector('.agregar').setAttribute('aria-label', `Agregar al carrito: ${nombre}`);
  tarjeta.querySelector('.comprar').setAttribute('aria-label', `Comprar ahora: ${nombre}`);
  return tarjeta;
}

// ---------- Botones de cada producto ----------

function tocarProducto(evento) {
  const boton = evento.target.closest('button');
  if (!boton) return;
  const tarjeta = boton.closest('.producto');
  const id = Number(tarjeta.dataset.id);

  if (boton.dataset.accion === 'comprar') {
    comprarAhora(id);
    return;
  }

  // Avisa en el mismo botón, y también a los lectores de pantalla.
  const texto = agregarAlCarrito(id) ? 'Agregado' : 'Llegaste al máximo';
  boton.textContent = texto;
  buscarId('aviso-carrito').textContent = `${texto}: ${tarjeta.querySelector('h3').textContent}`;
  clearTimeout(boton.espera);
  boton.espera = setTimeout(() => {
    boton.textContent = 'Agregar al carrito';
    buscarId('aviso-carrito').textContent = '';
  }, 1500);
}

// ---------- Traer los productos ----------

export async function cargar() {
  estado.textContent = 'Cargando productos…';
  reintentar.hidden = true;
  grilla.classList.add('cargando');
  avisarCarga(false);
  try {
    productos = await traerProductos();
    buscar.disabled = false;
    orden.disabled = false;
    usarCatalogo(productos);
    mostrar();
  } catch {
    estado.textContent = 'No pudimos cargar los productos. Revisá tu conexión y probá de nuevo.';
    reintentar.hidden = false;
    avisarCarga(true);
  } finally {
    grilla.classList.remove('cargando');
  }
}

export function iniciarProductos() {
  buscar.addEventListener('input', mostrar);
  orden.addEventListener('change', mostrar);
  categorias.addEventListener('click', (evento) => {
    const boton = evento.target.closest('button');
    if (boton) elegirCategoria(boton.dataset.categoria);
  });
  reintentar.addEventListener('click', cargar);
  grilla.addEventListener('click', tocarProducto);

  // Enter o "buscar" en el teclado del celular: guarda el teclado y muestra los resultados.
  buscar.form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    buscar.blur();
    buscarId('productos').scrollIntoView();
  });

  // "Inicio" y el logo vuelven a la portada, sin búsqueda ni categoría.
  for (const enlace of document.querySelectorAll('a[href="#inicio"]')) {
    enlace.addEventListener('click', () => {
      buscar.value = '';
      elegirCategoria('');
    });
  }

  cargar();
}
