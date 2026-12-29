// vidriera.js: las fotos de la portada y las marcas, con los productos que trae el servidor.
// En config.js se pueden elegir cuáles mostrar; lo que falte se completa solo.

import { CONFIG } from './config.js';
import { nombreParaMostrar, simplificar } from './formato.js';
import { ponerImagen } from './tarjeta.js';

const buscarId = (id) => document.getElementById(id);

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

export function armarVidriera(productos) {
  const conFoto = productos.filter((p) => p.foto);
  ponerBanners(conFoto);
  ponerAccesos(conFoto);
  ponerMarcas(productos);
}
