// notificaciones.js: la campana, con los productos que tienen poco stock o nada.

import { explicarAviso } from '../logica/inventario.js';
import { alternarDesplegable, cerrarDesplegable } from './desplegable.js';
import { copiarMolde, pintarEstado } from './estado.js';

const boton = document.getElementById('abrir-notificaciones');
const panel = document.getElementById('panel-notificaciones');
const lista = document.getElementById('lista-notificaciones');
const globo = document.getElementById('cantidad-notificaciones');

// alElegir recibe el id del producto que se tocó.
export function iniciarNotificaciones(alElegir) {
  boton.addEventListener('click', () => alternarDesplegable(panel, boton));
  lista.addEventListener('click', (evento) => {
    const aviso = evento.target.closest('button');
    if (!aviso) return;
    cerrarDesplegable();
    alElegir(Number(aviso.dataset.id));
  });
}

export function mostrarNotificaciones(productos) {
  // Primero los que no tienen nada.
  const conAviso = ['sin', 'bajo'].flatMap((estado) => productos.filter((p) => p.estado === estado));

  lista.replaceChildren(...conAviso.map((producto) => {
    const aviso = copiarMolde('molde-notificacion');
    aviso.dataset.id = producto.id;
    aviso.querySelector('strong').textContent = producto.nombre;
    aviso.querySelector('small').textContent = explicarAviso(producto);
    pintarEstado(aviso.querySelector('.estado'), producto.estado);
    return aviso;
  }));

  document.getElementById('sin-notificaciones').hidden = conAviso.length > 0;
  globo.hidden = conAviso.length === 0;
  globo.textContent = conAviso.length > 99 ? '99+' : conAviso.length;
  boton.setAttribute('aria-label', `Notificaciones: ${conAviso.length}`);
}
