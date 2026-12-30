// inventario.js: las reglas del negocio. Solo recibe datos y devuelve datos:
// no toca la pantalla ni habla con el backend.

/** @import { Producto, Variante, Estado, Vista } from '../tipos.js' */

export const STOCK_BAJO = 2;       // con esta cantidad o menos, avisa "Stock bajo"
export const MAXIMO = 2147483647;  // el número más grande que acepta la base de datos

export const TEXTO_ESTADO = { disponible: 'Disponible', bajo: 'Stock bajo', sin: 'Sin stock' };

const pesos = new Intl.NumberFormat('es-AR', {
  style: 'currency', currency: 'ARS', maximumFractionDigits: 0,
});
export const formatearPrecio = (precio) => pesos.format(precio);
export const formatearNumero = (numero) => numero.toLocaleString('es-AR');

// Junta la lista de productos con las filas de stock (una por talle o color).
/** @returns {Producto[]} */
export function armarProductos(productos, filasDeStock) {
  const porProducto = new Map(productos.map((p) => [p.id, []]));
  for (const fila of filasDeStock) {
    if (fila.variante_id === null) continue;
    porProducto.get(fila.producto_id)?.push({
      id: fila.variante_id,
      // El backend guarda "Unico" cuando no se escribe talle ni color.
      nombre: fila.variante === 'Unico' ? 'Único' : fila.variante,
      stock: fila.stock,
      color: fila.color ?? null,
      sinNombre: fila.variante === 'Unico',
    });
  }

  return productos.map((p) => {
    const variantes = porProducto.get(p.id);
    return {
      id: p.id,
      nombre: p.nombre,
      descripcion: p.descripcion ?? '',
      categoria: p.categoria ?? '',
      foto: p.foto ?? null,
      precio: p.precio,
      variantes,
      cantidad: variantes.reduce((total, v) => total + v.stock, 0),
      estado: estadoDeProducto(variantes),
    };
  });
}

/** @returns {Estado} */
export function estadoDeStock(stock) {
  if (stock === 0) return 'sin';
  return stock <= STOCK_BAJO ? 'bajo' : 'disponible';
}

// Sin stock: no queda nada. Stock bajo: a algún talle le quedan pocas o ninguna.
function estadoDeProducto(variantes) {
  if (variantes.every((v) => v.stock === 0)) return 'sin';
  return variantes.some((v) => v.stock <= STOCK_BAJO) ? 'bajo' : 'disponible';
}

// Por ejemplo: "S: quedan 2 · M: sin stock".
/** @param {Producto} producto */
export function explicarAviso(producto) {
  if (producto.variantes.length === 0) return 'Todavía no tiene stock cargado';
  return producto.variantes
    .filter((v) => v.stock <= STOCK_BAJO)
    .map((v) => `${v.nombre}: ${v.stock === 0 ? 'sin stock' : v.stock === 1 ? 'queda 1' : `quedan ${v.stock}`}`)
    .join(' · ');
}

// Pasa a minúsculas y saca las tildes: "Básica" y "basica" quedan iguales.
export const simplificar = (texto) =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/**
 * @param {Producto[]} productos
 * @param {Vista} vista
 */
export function filtrarYOrdenar(productos, { texto, estado, campo, sentido }) {
  const buscado = simplificar(texto);
  const signo = sentido === 'asc' ? 1 : -1;
  const porNombre = (a, b) => a.nombre.localeCompare(b.nombre, 'es', { numeric: true });

  return productos
    .filter((p) => simplificar(p.nombre).includes(buscado) && (estado === '' || p.estado === estado))
    .sort((a, b) => signo * (campo === 'nombre' ? porNombre(a, b) : a[campo] - b[campo]) || porNombre(a, b));
}

// Acepta "15000", "15.000" y "$ 15.000". Si no es un entero válido, devuelve null.
export function leerEntero(texto) {
  const limpio = texto.replace(/[$\s]/g, '');
  if (!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(limpio)) return null;
  const numero = Number(limpio.replaceAll('.', ''));
  return numero <= MAXIMO ? numero : null;
}

// Arma el archivo para Excel: una línea por talle o color.
/** @param {Producto[]} productos */
export function armarCsv(productos) {
  const lineas = [['Producto', 'Descripción', 'Talle o color', 'Cantidad', 'Estado', 'Precio']];
  for (const p of productos) {
    const variantes = p.variantes.length > 0 ? p.variantes : [{ nombre: '', stock: 0 }];
    for (const v of variantes) {
      lineas.push([p.nombre, p.descripcion, v.nombre, v.stock, TEXTO_ESTADO[estadoDeStock(v.stock)], p.precio]);
    }
  }
  // El \uFEFF del principio hace que Excel muestre bien las tildes.
  return '\uFEFF' + lineas.map((linea) => linea.map(celdaCsv).join(';')).join('\r\n');
}

function celdaCsv(valor) {
  let texto = String(valor);
  // Un texto que empieza así, Excel lo tomaría como una fórmula.
  if (typeof valor === 'string' && /^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
  return `"${texto.replaceAll('"', '""')}"`;
}
