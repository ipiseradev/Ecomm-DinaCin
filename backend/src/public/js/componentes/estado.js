// estado.js: el puntito de color con "Disponible", "Stock bajo" o "Sin stock".

import { TEXTO_ESTADO } from '../logica/inventario.js';

export function pintarEstado(elemento, estado) {
  elemento.className = `estado ${estado}`;
  elemento.textContent = TEXTO_ESTADO[estado];
}

// Copia un <template> y devuelve su primer elemento.
export const copiarMolde = (id) =>
  document.getElementById(id).content.cloneNode(true).firstElementChild;
