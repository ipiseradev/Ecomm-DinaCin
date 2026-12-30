// vidriera.js: las fotos de la portada, las marcas y los destacados, con los productos que trae el servidor.
// En config.js se pueden elegir cuáles mostrar; lo que falte se completa solo.

import { agregarAlCarrito } from './carrito-panel.js';
import { CONFIG } from './config.js';
import { abrirDetalle } from './detalle.js';
import { nombreParaMostrar, simplificar } from './formato.js';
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

function ponerBanners(conFoto) {
  const categorias = [null, 'Labios', 'Piel']; // el primero mezcla todo
  document.querySelectorAll('.banner-fotos').forEach((grupo, n) => {
    const candidatos = conFoto.filter((p) => !categorias[n] || p.categoria === categorias[n]);
    const fotos = ordenar(candidatos, CONFIG.vidriera.banners[n]).slice(0, grupo.children.length);
    // Sin fotos suficientes, el banner queda solo con el texto.
    grupo.hidden = fotos.length < grupo.children.length;
    fotos.forEach((producto, i) => {
      const marco = grupo.children[i].querySelector('.imagen');
      ponerImagen(marco, producto, nombreParaMostrar(producto.nombre));
      if (n === 0) marco.querySelector('img').loading = 'eager'; // es lo primero que se ve
    });
  });
}

// Accesos redondos y mosaicos. La foto es decorativa: el botón ya tiene el nombre.
function ponerFoto(boton, candidatos, elegido) {
  const [producto] = ordenar(candidatos, [elegido]);
  if (producto) ponerImagen(boton.querySelector('.imagen'), producto, '');
}

function ponerAccesos(conFoto) {
  document.querySelectorAll('.accesos button').forEach((boton, i) => {
    const { categoria } = boton.dataset;
    const candidatos = conFoto.filter((p) => !categoria || p.categoria === categoria);
    ponerFoto(boton, candidatos, CONFIG.vidriera.accesos[i]);
  });
  for (const boton of document.querySelectorAll('.mosaicos button')) {
    const { categoria } = boton.dataset;
    ponerFoto(boton, conFoto.filter((p) => p.categoria === categoria), CONFIG.vidriera.categorias[categoria]);
  }
}

function ponerMarcas(productos) {
  const nombres = productos.map((p) => simplificar(p.nombre));
  const presentes = CONFIG.marcas.filter((marca) => nombres.some((n) => n.includes(simplificar(marca))));
  buscarId('marcas-lista').replaceChildren(...presentes.map((marca) => {
    const item = document.createElement('li');
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.dataset.marca = marca;
    boton.textContent = marca;
    item.append(boton);
    return item;
  }));
  buscarId('marcas').hidden = presentes.length === 0;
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
  const texto = agregarAlCarrito(id) ? 'Agregado' : 'Ya tenés el máximo';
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
  ponerBanners(conFoto);
  ponerAccesos(conFoto);
  ponerMarcas(productos);
  ponerDestacados(conFoto);
}
