// mensajes.js: los avisos de "se guardó" y de error.

const mensaje = document.getElementById('mensaje');
const caja = document.getElementById('mensaje-caja');
const parrafo = document.getElementById('mensaje-texto');
const boton = document.getElementById('mensaje-accion');
let reloj;

export function mostrarExito(texto) {
  mostrar(texto, false);
  reloj = setTimeout(ocultarMensaje, 4000);
}

// accion es opcional: { texto, alTocar } agrega un botón, por ejemplo "Reintentar".
export function mostrarError(texto, accion) {
  mostrar(texto, true, accion);
}

function mostrar(texto, esError, accion) {
  clearTimeout(reloj);
  ubicarMensaje();
  parrafo.textContent = texto;
  caja.classList.toggle('error', esError);
  boton.hidden = !accion;
  boton.textContent = accion?.texto ?? '';
  boton.onclick = accion?.alTocar ?? null;
  caja.hidden = false;
}

export function ocultarMensaje() {
  clearTimeout(reloj);
  caja.hidden = true;
}

// Una ventana abierta tapa todo lo demás, así que el aviso tiene que ir adentro.
export function ubicarMensaje() {
  const lugar = document.querySelector('dialog[open]') ?? document.body;
  if (mensaje.parentElement !== lugar) lugar.prepend(mensaje);
  if (lugar !== document.body) lugar.scrollTop = 0;
}

document.getElementById('mensaje-cerrar').addEventListener('click', ocultarMensaje);
