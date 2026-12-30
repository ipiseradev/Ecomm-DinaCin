// marcas.js: la marca de un producto se detecta en su nombre. La usan la portada y los filtros.

import { CONFIG } from './config.js';
import { simplificar } from './formato.js';

export const esDeMarca = ({ nombre }, marca) => simplificar(nombre).includes(simplificar(marca));

// Las marcas de config.js que aparecen en algún producto, con cuántos tiene cada una.
export const marcasPresentes = (productos) => CONFIG.marcas
  .map((marca) => ({ marca, cantidad: productos.filter((p) => esDeMarca(p, marca)).length }))
  .filter(({ cantidad }) => cantidad > 0);
