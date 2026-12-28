// carrito.js: los datos del carrito. No toca la pantalla.
// Guarda en el navegador solo el id y la cantidad: [{ id, cantidad }].
// El nombre y el precio no se guardan, porque pueden cambiar.

const CLAVE = 'dinas-cin-carrito';
export const CANTIDAD_MAXIMA = 99; // por producto

let articulos = leer();

// Lo guardado puede estar roto o no poder leerse: en ese caso, se descarta lo que no sirva.
function leer() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE));
    if (!Array.isArray(guardado)) return [];
    const vistos = new Set();
    return guardado
      .filter((articulo) => {
        const sirve = Number.isInteger(articulo?.id) && Number.isInteger(articulo.cantidad)
          && articulo.cantidad > 0 && !vistos.has(articulo.id);
        if (sirve) vistos.add(articulo.id);
        return sirve;
      })
      .map(({ id, cantidad }) => ({ id, cantidad: Math.min(cantidad, CANTIDAD_MAXIMA) }));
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

export const cantidadDe = (id) => articulos.find((articulo) => articulo.id === id)?.cantidad ?? 0;

export function cambiarCantidad(id, cantidad) {
  const nueva = Math.min(Math.max(cantidad, 1), CANTIDAD_MAXIMA);
  const articulo = articulos.find((uno) => uno.id === id);
  if (articulo) articulo.cantidad = nueva;
  else articulos.push({ id, cantidad: nueva });
  guardar();
}

export function quitar(id) {
  articulos = articulos.filter((articulo) => articulo.id !== id);
  guardar();
}

// Saca los productos que ya no existen y devuelve cuántos sacó.
export function dejarSolo(idsQueExisten) {
  const antes = articulos.length;
  articulos = articulos.filter(({ id }) => idsQueExisten.has(id));
  if (articulos.length !== antes) guardar();
  return antes - articulos.length;
}

// Avisa cuando el carrito cambió en otra pestaña de la tienda.
export function alCambiarEnOtraPestana(avisar) {
  window.addEventListener('storage', ({ key }) => {
    if (key !== CLAVE && key !== null) return; // null: se borró todo lo guardado
    articulos = leer();
    avisar();
  });
}
