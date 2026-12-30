// tarjeta.js: lo que se dibuja de un producto, en la grilla y en el detalle.
// Los datos se escriben siempre con textContent: así un nombre raro
// se muestra como texto y nunca se ejecuta como código.

import { enPesos, nombreDeCategoria, nombreParaMostrar, simplificar } from './formato.js';
import { marcaDe } from './marcas.js';

// Solo las variantes cuyo nombre empieza con un color tienen circulito.
const COLORES = {
  negro: '#1d1b1c', blanco: '#ffffff', gris: '#9b9a9e', plateado: '#c6c8cc', dorado: '#c9a24b',
  rosa: '#f2a7bd', rosado: '#f2a7bd', fucsia: '#d81b72', rojo: '#c4202f', bordo: '#7b0f2e',
  coral: '#f2776a', naranja: '#ee8a2e', amarillo: '#f4d03f', verde: '#5fa872', turquesa: '#35b6b4',
  celeste: '#8fc7ea', azul: '#2f5da8', lila: '#c3a6dd', violeta: '#7d4ba3', marron: '#7a4b33',
  beige: '#e3cfb4', nude: '#d6a98d',
};
const MAXIMO_DE_CIRCULOS = 5;

export function colorDe(variante) {
  const palabra = simplificar(variante).split(/\s+/)[0];
  return COLORES[palabra] ?? COLORES[palabra.replace(/a$/, 'o')]; // "roja" es "rojo"
}

// Los circulitos de la tarjeta: los colores con stock o, si no queda ninguno, todos.
export function coloresDe(colores = []) {
  const conStock = colores.filter(({ stock }) => stock > 0);
  return (conStock.length > 0 ? conStock : colores)
    .map(({ nombre, color }) => ({ nombre: nombreParaMostrar(nombre), color: color ?? colorDe(nombre) }))
    .filter(({ color }) => color);
}

// El circulito de un color para elegir. Si no se conoce el color, queda uno neutro.
export function circuloDe(nombre, color) {
  const circulo = document.createElement('span');
  circulo.className = 'circulo';
  const fondo = color ?? colorDe(nombre);
  if (fondo) circulo.style.background = fondo;
  circulo.setAttribute('aria-hidden', 'true');
  return circulo;
}

export function ponerColores(lista, colores) {
  lista.hidden = colores.length === 0;
  lista.setAttribute('aria-label', `Colores: ${colores.map((c) => c.nombre).join(', ')}`);
  const circulos = colores.slice(0, MAXIMO_DE_CIRCULOS).map(({ nombre, color }) => {
    const circulo = document.createElement('li');
    circulo.style.background = color;
    circulo.title = nombre;
    return circulo;
  });
  if (colores.length > MAXIMO_DE_CIRCULOS) {
    const resto = document.createElement('li');
    resto.className = 'mas-colores';
    resto.textContent = `+${colores.length - MAXIMO_DE_CIRCULOS}`;
    circulos.push(resto);
  }
  lista.replaceChildren(...circulos);
}

// La foto es opcional. Si el producto no tiene, o no carga, queda el dibujo de la categoría.
export function ponerImagen(marco, { foto, categoria }, nombre) {
  const dibujo = categoria ? simplificar(categoria).replaceAll(' ', '-') : 'otros';
  const hayDibujo = document.getElementById(`cat-${dibujo}`);
  marco.querySelector('use').setAttribute('href', `#cat-${hayDibujo ? dibujo : 'otros'}`);
  marco.querySelector('img')?.remove();
  marco.classList.remove('con-foto', 'cargando-foto');
  if (!foto) return;

  const imagen = document.createElement('img');
  imagen.alt = nombre;
  imagen.loading = 'lazy';
  // Hasta que llega la foto, el lugar late en vez de quedar en blanco.
  const terminar = () => marco.classList.remove('cargando-foto');
  imagen.addEventListener('load', terminar);
  imagen.addEventListener('error', () => { terminar(); imagen.remove(); marco.classList.remove('con-foto'); });
  imagen.src = foto;
  marco.classList.add('con-foto', 'cargando-foto');
  marco.append(imagen);
}

// La marca se muestra solo si el nombre del producto la dice.
export function ponerMarca(elemento, producto) {
  const marca = marcaDe(producto);
  elemento.textContent = marca ?? '';
  elemento.hidden = !marca;
}

function armarDisponibilidad({ stock }) {
  const texto = document.createElement('p');
  texto.className = stock === 1 ? 'disponibilidad poco' : 'disponibilidad';
  if (stock === 0) texto.textContent = 'Sin stock';
  else texto.textContent = stock === 1 ? 'Última unidad' : `${stock} disponibles`;
  return texto;
}

export function armarTarjeta(producto) {
  const tarjeta = document.getElementById('molde-producto').content.cloneNode(true).firstElementChild;
  const nombre = nombreParaMostrar(producto.nombre);
  tarjeta.dataset.id = producto.id;

  ponerImagen(tarjeta.querySelector('.imagen'), producto, nombre);
  ponerColores(tarjeta.querySelector('.colores'), coloresDe(producto.colores));
  // En la tarjeta, sin marca se muestra la categoría.
  const marca = tarjeta.querySelector('.marca');
  marca.textContent = marcaDe(producto) ?? nombreDeCategoria(producto.categoria);
  marca.hidden = marca.textContent === '';
  const titulo = tarjeta.querySelector('h3');
  titulo.textContent = nombre;
  titulo.title = nombre; // si no entra en dos líneas, se ve entero al pasar el mouse
  tarjeta.querySelector('.precio').textContent = enPesos(producto.precio);
  tarjeta.querySelector('.precio').after(armarDisponibilidad(producto));
  tarjeta.querySelector('.ver').setAttribute('aria-label', `Ver producto: ${nombre}`);
  return tarjeta;
}
