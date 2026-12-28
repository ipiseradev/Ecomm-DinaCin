// salir.js: el botón "Salir", que cierra la sesión y vuelve al login.

import { cerrarSesion } from '../servicios/api.js';
import { mostrarError } from './mensajes.js';

const boton = document.getElementById('salir');

export function iniciarSalir() {
  boton.addEventListener('click', async () => {
    boton.disabled = true;
    try {
      await cerrarSesion();
      location.replace('/login.html');
    } catch {
      boton.disabled = false;
      mostrarError('No pudimos cerrar la sesión. Revisá internet y probá de nuevo.');
    }
  });
}
