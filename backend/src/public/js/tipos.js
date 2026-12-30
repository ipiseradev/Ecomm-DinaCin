// tipos.js: describe la forma de los datos. No ejecuta nada:
// sirve para que el editor ayude y para saber qué trae cada objeto.

/**
 * Un talle o color de un producto.
 * @typedef {Object} Variante
 * @property {number} id
 * @property {string} nombre
 * @property {number} stock
 * @property {string|null} color el del circulito, "#rrggbb"; null: automático
 * @property {boolean} sinNombre es el stock sin talle ni color
 */

/** @typedef {'disponible' | 'bajo' | 'sin'} Estado */

/**
 * Un producto con sus talles o colores ya agrupados.
 * @typedef {Object} Producto
 * @property {number} id
 * @property {string} nombre
 * @property {string} descripcion
 * @property {string} categoria vacía si no tiene
 * @property {number} precio
 * @property {Variante[]} variantes
 * @property {number} cantidad suma del stock de todas las variantes
 * @property {Estado} estado
 */

/**
 * Lo que se eligió para ver la lista.
 * @typedef {Object} Vista
 * @property {string} texto lo escrito en el buscador
 * @property {Estado | ''} estado
 * @property {'nombre' | 'cantidad' | 'precio'} campo
 * @property {'asc' | 'desc'} sentido
 */

export {};
