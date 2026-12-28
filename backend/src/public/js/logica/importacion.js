// importacion.js: convierte las filas de una planilla en productos y decide qué falta cargar.
// Solo recibe datos y devuelve datos: no toca la pantalla ni habla con el backend.

/** @import { Producto } from '../tipos.js' */
/** @import { Hoja } from '../servicios/excel.js' */

import { MAXIMO, leerEntero, simplificar } from './inventario.js';

const LARGO_NOMBRE = 150;  // límites de la base de datos
const LARGO_VARIANTE = 60;
const FILAS_DE_TITULO = 20; // hasta qué fila se buscan los títulos

/**
 * @typedef {Object} ProductoImportado
 * @property {string} nombre
 * @property {string} descripcion
 * @property {number} precio
 * @property {{ nombre: string, stock: number }[]} variantes
 */

// ---------- Reconocer las columnas por su título ----------

// Por cada dato, los títulos que se aceptan, del más claro al menos claro.
const TITULOS = {
  producto: ['producto', 'nombre del producto', 'nombre', 'articulo', 'nombre del articulo', 'productos', 'articulos'],
  precio: ['precio', 'precio de venta', 'precio venta', 'precio final', 'precio unitario', 'precio en pesos', 'precio $', 'precios', 'valor'],
  cantidad: ['cantidad', 'stock', 'cantidad inicial', 'stock actual', 'cantidad en stock', 'unidades', 'existencias'],
  variante: ['talle o color', 'talles o colores', 'variante', 'talle/color', 'talle y color'],
  talle: ['talle', 'talles', 'talla'],
  color: ['color', 'colores'],
  descripcion: ['descripcion', 'detalle', 'detalles'],
};

const comoTexto = (celda) => (celda === undefined ? '' : String(celda).trim());

function reconocerColumnas(celdas) {
  const titulos = Array.from(celdas, (celda) =>
    simplificar(comoTexto(celda)).replace(/[():*.]/g, ' ').replace(/\s+/g, ' ').trim());

  const columnas = {};
  for (const [dato, aceptados] of Object.entries(TITULOS)) {
    const encontrado = aceptados.find((titulo) => titulos.includes(titulo));
    if (encontrado) columnas[dato] = titulos.indexOf(encontrado);
  }
  // Hay listas donde el nombre del producto está bajo "Descripción".
  if (columnas.producto === undefined && columnas.descripcion !== undefined) {
    columnas.producto = columnas.descripcion;
    delete columnas.descripcion;
  }
  return columnas.producto !== undefined && columnas.precio !== undefined ? columnas : null;
}

// ---------- Leer la planilla ----------

/** @param {Hoja[]} hojas */
export function leerPlanilla(hojas) {
  /** @type {Map<string, ProductoImportado>} */
  const productos = new Map();
  const problemas = [];
  const sinUsar = new Set(); // títulos de columnas que el panel no guarda
  let hojasLeidas = 0;

  for (const hoja of hojas) {
    const filas = hoja.filas.filter(({ celdas }) => celdas.some((celda) => comoTexto(celda) !== ''));
    if (filas.length === 0) continue;

    const inicio = filas.slice(0, FILAS_DE_TITULO).findIndex(({ celdas }) => reconocerColumnas(celdas));
    if (inicio === -1) {
      problemas.push(`Hoja "${hoja.nombre}": no encontramos los títulos "Producto" y "Precio".`);
      continue;
    }

    hojasLeidas++;
    const titulos = filas[inicio].celdas;
    const columnas = reconocerColumnas(titulos);
    const usadas = Object.values(columnas);
    titulos.forEach((titulo, i) => {
      const texto = comoTexto(titulo);
      // "Estado" sale en Exportar, pero no hace falta cargarlo: se calcula con la cantidad.
      if (texto !== '' && !usadas.includes(i) && simplificar(texto) !== 'estado') sinUsar.add(texto);
    });

    let anterior = null;
    for (const { numero, celdas } of filas.slice(inicio + 1)) {
      const lugar = hojas.length > 1 ? `Hoja "${hoja.nombre}", fila ${numero}` : `Fila ${numero}`;
      const { problema, producto } = agregarFila(productos, celdas, columnas, anterior);
      if (problema) problemas.push(`${lugar}: ${problema}`);
      anterior = producto;
    }
  }

  return { productos: [...productos.values()], problemas, sinUsar: [...sinUsar], hojasLeidas };
}

// Suma una fila a la lista. "anterior" es el producto de la fila de arriba.
function agregarFila(productos, celdas, columnas, anterior) {
  const leer = (dato) => (columnas[dato] === undefined ? '' : comoTexto(celdas[columnas[dato]]));
  // Exportar agrega un ' a los textos que Excel tomaría como fórmula: acá se saca.
  const leerNombre = (dato) => leer(dato).replace(/^'(?=[=+\-@])/, '');

  const variante = leerVariante(leerNombre('variante')
    || [leerNombre('talle'), leerNombre('color')].filter(Boolean).join(' '));
  let nombre = leerNombre('producto');

  // Nombre vacío pero con talle: es otro talle del producto de arriba.
  const sigueAlAnterior = nombre === '' && variante !== '';
  if (sigueAlAnterior && anterior) nombre = anterior.nombre;

  const fallar = (problema) => ({ problema, producto: sigueAlAnterior ? anterior : null });
  if (nombre === '') return fallar('falta el nombre del producto.');
  if (nombre.length > LARGO_NOMBRE) return fallar(`el nombre tiene más de ${LARGO_NOMBRE} letras.`);
  if (variante.length > LARGO_VARIANTE) return fallar(`el talle o color tiene más de ${LARGO_VARIANTE} letras.`);

  const clave = simplificar(nombre);
  let producto = productos.get(clave);

  const precioVacio = leer('precio') === '';
  const precio = precioVacio ? producto?.precio : aEntero(celdas[columnas.precio]);
  if (precio === undefined) return fallar(`"${nombre}" no tiene precio.`);
  if (precio === null) return fallar(`el precio de "${nombre}" (${leer('precio')}) no es un número entero, sin centavos.`);

  const stock = leer('cantidad') === '' ? 0 : aEntero(celdas[columnas.cantidad]);
  if (stock === null) return fallar(`la cantidad de "${nombre}" (${leer('cantidad')}) no es un número entero.`);

  if (!producto) {
    producto = { nombre, descripcion: leerNombre('descripcion'), precio, variantes: [] };
    productos.set(clave, producto);
  }
  if (producto.variantes.some((v) => simplificar(v.nombre) === simplificar(variante))) {
    return { producto, problema: `"${nombre}"${variante ? `, ${variante},` : ''} está repetido. Se usó el primero.` };
  }
  producto.variantes.push({ nombre: variante, stock });

  return precio === producto.precio
    ? { producto }
    : { producto, problema: `"${nombre}" tiene más de un precio. Se usó el primero.` };
}

// "Único" y "—" quieren decir que el producto no tiene talles ni colores.
const leerVariante = (texto) => (['unico', '—', '-'].includes(simplificar(texto)) ? '' : texto);

function aEntero(celda) {
  if (typeof celda === 'number') {
    const entero = Math.round(celda);
    // Las fórmulas de Excel a veces dan 14999,9999999 en lugar de 15000.
    return Math.abs(celda - entero) < 1e-6 && entero >= 0 && entero <= MAXIMO ? entero : null;
  }
  return leerEntero(comoTexto(celda).replace(/[.,]0{1,2}$/, '')); // "15.000,00" es 15000
}

// ---------- Comparar con lo que ya está cargado ----------

/**
 * Los productos se reconocen por el nombre. Lo que ya está cargado no se toca:
 * por eso se puede importar dos veces el mismo archivo sin duplicar nada.
 * @param {ProductoImportado[]} importados
 * @param {Producto[]} existentes
 */
export function calcularFaltantes(importados, existentes) {
  const porNombre = new Map();
  for (const p of existentes) {
    if (!porNombre.has(simplificar(p.nombre))) porNombre.set(simplificar(p.nombre), p);
  }

  const faltantes = [];
  let yaEstaban = 0;
  for (const producto of importados) {
    const existente = porNombre.get(simplificar(producto.nombre));
    const cargadas = existente?.variantes.map((v) => simplificar(leerVariante(v.nombre))) ?? [];
    const variantes = producto.variantes.filter((v) =>
      !cargadas.includes(simplificar(v.nombre)) && !(v.nombre === '' && cargadas.length > 0));

    if (variantes.length === 0) yaEstaban++;
    else faltantes.push({ ...producto, id: existente?.id ?? null, variantes });
  }
  return { faltantes, yaEstaban };
}
