// vidriera.js: las fotos de la portada y los destacados, con los productos que trae el servidor.
// En config.js se pueden elegir cuáles mostrar; lo que falte se completa solo.

import { avisar } from './aviso.js';
import { agregarAlCarrito } from './carrito-panel.js';
import { CONFIG } from './config.js';
import { abrirDetalle } from './detalle.js';
import { nombreParaMostrar } from './formato.js';
import { tieneColores } from './stock.js';
import { armarTarjeta, ponerImagen } from './tarjeta.js';

const CUANTOS_DESTACADOS = 4;

const buscarId = (id) => document.getElementById(id);
const lista = buscarId('destacados-lista');
let catalogo = [];

// Primero los elegidos a mano (en ese orden), después los que tienen stock y al final el resto.
function ordenar(candidatos, elegidos = []) {
  const puesto = ({ id, disponible }) => {
    const lugar = elegidos.indexOf(id);
    if (lugar >= 0) return lugar;
    return elegidos.length + (disponible ? 0 : 1);
  };
  return [...candidatos].sort((a, b) => puesto(a) - puesto(b));
}

// Las tres fotos grandes de arriba. Sin suficientes, queda solo el texto.
function ponerHero(conFoto) {
  const grupo = buscarId('hero-fotos');
  const fotos = ordenar(conFoto, CONFIG.vidriera.hero).slice(0, grupo.children.length);
  grupo.hidden = fotos.length < grupo.children.length;
  if (grupo.hidden) return;
  fotos.forEach((producto, i) => {
    const marco = grupo.children[i];
    ponerImagen(marco, producto, nombreParaMostrar(producto.nombre));
    marco.querySelector('img').loading = 'eager'; // es lo primero que se ve
  });
}

// Una foto por categoría. Es decorativa: el botón ya tiene el nombre.
function ponerCategorias(conFoto) {
  for (const boton of document.querySelectorAll('.mosaicos button')) {
    const { categoria } = boton.dataset;
    const elegido = CONFIG.vidriera.categorias[categoria];
    const [producto] = ordenar(conFoto.filter((p) => p.categoria === categoria), [elegido]);
    if (producto) ponerImagen(boton.querySelector('.imagen'), producto, '');
  }
}

function armarDestacado(producto) {
  const tarjeta = armarTarjeta(producto);
  const nombre = nombreParaMostrar(producto.nombre);
  tarjeta.classList.add('destacado');
  tarjeta.querySelector('.colores').remove();

  // El nombre abre el detalle también con el teclado.
  const titulo = document.createElement('button');
  titulo.type = 'button';
  titulo.textContent = nombre.replace(/ (?=u$)/i, '\u00a0'); // que la "u" de unidades no quede sola
  tarjeta.querySelector('h3').replaceChildren(titulo);

  const disponibilidad = document.createElement('p');
  disponibilidad.className = 'disponibilidad';
  disponibilidad.textContent = 'Disponible';
  tarjeta.querySelector('.precio').after(disponibilidad);

  const agregar = tarjeta.querySelector('.ver');
  // Con colores hay que elegir uno, así que el botón abre el detalle.
  const accion = tieneColores(producto) ? 'Elegir color' : 'Agregar al carrito';
  agregar.textContent = accion;
  agregar.setAttribute('aria-label', `${accion}: ${nombre}`);
  return tarjeta;
}

// Solo productos con foto y stock.
function ponerDestacados(conFoto) {
  const elegidos = ordenar(conFoto.filter((p) => p.disponible), CONFIG.vidriera.destacados)
    .slice(0, CUANTOS_DESTACADOS);
  lista.replaceChildren(...elegidos.map(armarDestacado));
  buscarId('destacados').hidden = elegidos.length === 0;
}

function tocarDestacado(evento) {
  const tocado = evento.target.closest('.ver, .imagen, h3 button');
  if (!tocado) return;
  const tarjeta = tocado.closest('.producto');
  const id = Number(tarjeta.dataset.id);
  const producto = catalogo.find((p) => p.id === id);
  if (!tocado.matches('.ver') || tieneColores(producto)) {
    abrirDetalle(producto);
    return;
  }
  const sumado = agregarAlCarrito(id);
  const texto = sumado ? 'Agregado' : 'Ya tenés el máximo';
  avisar(`${sumado ? 'Agregado al carrito' : texto}: ${tarjeta.querySelector('h3').textContent}`);
  tocado.textContent = texto;
  buscarId('destacados-aviso').textContent = `${texto}: ${tarjeta.querySelector('h3').textContent}`;
  clearTimeout(tocado.espera);
  tocado.espera = setTimeout(() => { tocado.textContent = 'Agregar al carrito'; }, 1500);
}

export function iniciarVidriera() {
  lista.addEventListener('click', tocarDestacado);
}

export function armarVidriera(productos) {
  catalogo = productos;
  const conFoto = productos.filter((p) => p.foto);
  ponerHero(conFoto);
  ponerCategorias(conFoto);
  ponerDestacados(conFoto);
}
