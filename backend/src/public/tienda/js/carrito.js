// carrito.js: los datos del carrito. No toca la pantalla.
// Guarda en el navegador solo el id, el color y la cantidad: [{ id, varianteId, cantidad }].
// varianteId es null si el producto no tiene colores.
// El nombre y el precio no se guardan, porque pueden cambiar.

const CLAVE = 'dinas-cin-carrito';
export const CANTIDAD_MAXIMA = 99; // por producto y color

let articulos = leer();

const esEl = (id, varianteId) => (articulo) => articulo.id === id && articulo.varianteId === varianteId;

// Lo guardado puede estar roto o no poder leerse: en ese caso, se descarta lo que no sirva.
function leer() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE));
    if (!Array.isArray(guardado)) return [];
    const vistos = new Set();
    return guardado
      .filter((articulo) => Number.isInteger(articulo?.id) && Number.isInteger(articulo.cantidad)
        && articulo.cantidad > 0)
      .map(({ id, varianteId, cantidad }) => ({
        id,
        varianteId: Number.isInteger(varianteId) ? varianteId : null,
        cantidad: Math.min(cantidad, CANTIDAD_MAXIMA),
      }))
      .filter(({ id, varianteId }) => {
        const clave = `${id}:${varianteId}`;
        const repetido = vistos.has(clave);
        vistos.add(clave);
        return !repetido;
      });
  } catch {
    return [];
  }
}

// Si el navegador no deja guardar, el carrito funciona igual hasta que se cierre la página.
function guardar() {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(articulos));
  } catch { /* no hay nada para hacer */ }
}

export const verArticulos = () => articulos;

export const cantidadDe = (id, varianteId = null) => articulos.find(esEl(id, varianteId))?.cantidad ?? 0;

export function cambiarCantidad(id, varianteId, cantidad) {
  const nueva = Math.min(Math.max(cantidad, 1), CANTIDAD_MAXIMA);
  const articulo = articulos.find(esEl(id, varianteId));
  if (articulo) articulo.cantidad = nueva;
  else articulos.push({ id, varianteId, cantidad: nueva });
  guardar();
}

export function quitar(id, varianteId = null) {
  const es = esEl(id, varianteId);
  articulos = articulos.filter((articulo) => !es(articulo));
  guardar();
}

// Ajusta el carrito al stock actual. maximoDe(articulo) dice cuántas se pueden llevar (0: ninguna).
export function ajustarAlStock(maximoDe) {
  let sacados = 0;
  let recortados = 0;
  articulos = articulos.filter((articulo) => {
    const maximo = maximoDe(articulo);
    if (maximo < 1) { sacados++; return false; }
    if (articulo.cantidad > maximo) { articulo.cantidad = maximo; recortados++; }
    return true;
  });
  if (sacados || recortados) guardar();
  return { sacados, recortados };
}

// Avisa cuando el carrito cambió en otra pestaña de la tienda.
export function alCambiarEnOtraPestana(avisar) {
  window.addEventListener('storage', ({ key }) => {
    if (key !== CLAVE && key !== null) return; // null: se borró todo lo guardado
    articulos = leer();
    avisar();
  });
}
