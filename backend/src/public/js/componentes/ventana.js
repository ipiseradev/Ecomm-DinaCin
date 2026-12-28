// ventana.js: lo que comparten todas las ventanas (<dialog>) y sus formularios.

import { ocultarMensaje, ubicarMensaje } from './mensajes.js';

export function abrirVentana(ventana) {
  cerrarVentanas();
  ocultarMensaje();
  ventana.showModal();
}

export function cerrarVentanas() {
  for (const ventana of document.querySelectorAll('dialog[open]')) ventana.close();
}

export const estaGuardando = (form) => form.querySelector('fieldset').disabled;

// Conecta un formulario con lo que hay que hacer al guardarlo.
// Mientras se guarda, lo desactiva entero para que no se mande dos veces.
export function alGuardar(form, tarea) {
  form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    if (estaGuardando(form)) return;

    const datos = Object.fromEntries(new FormData(form));
    for (const campo in datos) datos[campo] = datos[campo].trim();

    const campos = form.querySelector('fieldset');
    const boton = form.querySelector('.principal');
    const texto = boton.textContent;

    ocultarMensaje();
    campos.disabled = true;
    boton.textContent = 'Guardando…';
    try {
      await tarea(datos);
    } finally {
      campos.disabled = false;
      boton.textContent = texto;
    }
  });
}

for (const ventana of document.querySelectorAll('dialog')) {
  ventana.querySelector('.cancelar').addEventListener('click', () => ventana.close());
  // "cancel" es la tecla Escape o el botón "atrás": mientras se guarda, no cierra.
  ventana.addEventListener('cancel', (evento) => {
    const form = ventana.querySelector('form');
    if (form && estaGuardando(form)) evento.preventDefault();
  });
  ventana.addEventListener('close', ubicarMensaje);
}
