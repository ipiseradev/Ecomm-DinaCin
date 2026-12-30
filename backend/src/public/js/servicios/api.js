// api.js: lo único que habla con el backend.
// Si algo sale mal, siempre lanza un ErrorApi con un mensaje listo para mostrar.

const ESPERA_MAXIMA = 10000; // 10 segundos
const ESPERA_FOTO = 90000;

export class ErrorApi extends Error {
  // estado: el código que respondió el servidor (0 si no hubo respuesta).
  // dudoso: true si no sabemos si el cambio llegó a guardarse.
  constructor(mensaje, estado, dudoso) {
    super(mensaje);
    this.estado = estado;
    this.dudoso = dudoso;
  }
}

// Pasa a true cuando el servidor avisa que ya no hay sesión y se vuelve al login.
export let sesionVencida = false;

// archivo: para mandar una foto tal cual, en lugar de datos.
async function pedir(ruta, metodo = 'GET', datos, archivo) {
  const guarda = metodo !== 'GET';
  let respuesta;
  let contenido;

  try {
    respuesta = await fetch(ruta, {
      method: metodo,
      headers: archivo ? { 'Content-Type': archivo.type } : datos ? { 'Content-Type': 'application/json' } : {},
      body: archivo ?? (datos ? JSON.stringify(datos) : undefined),
      // Subir una foto con datos del celular puede tardar bastante más.
      signal: AbortSignal.timeout(archivo ? ESPERA_FOTO : ESPERA_MAXIMA),
    });
    contenido = await respuesta.text();
  } catch {
    // Sin internet, servidor apagado o demasiada demora.
    throw new ErrorApi(
      guarda
        ? 'Se cortó la conexión y no sabemos si se guardó. Actualizá la lista y fijate antes de repetirlo.'
        : 'No nos pudimos conectar. Revisá internet y probá de nuevo.',
      0,
      guarda,
    );
  }

  if (respuesta.status === 401) {
    sesionVencida = true;
    location.replace('/login.html?error=vencida');
    return new Promise(() => {}); // la página se está yendo: no hay nada más para hacer
  }

  if (respuesta.status === 204) return null; // salió bien y no hay nada para leer

  const json = leerJson(contenido);
  if (respuesta.ok && json !== null) return json;

  if (respuesta.ok || respuesta.status >= 500) {
    throw new ErrorApi(
      guarda
        ? 'El sistema tuvo un problema y no sabemos si se guardó. Actualizá la lista y fijate antes de repetirlo.'
        : 'El sistema tuvo un problema. Probá de nuevo en un ratito.',
      respuesta.status,
      guarda,
    );
  }

  throw new ErrorApi(json?.error ?? 'No se pudo hacer. Probá de nuevo.', respuesta.status, false);
}

function leerJson(texto) {
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
}

export const cerrarSesion = () => pedir('/logout', 'POST');

export const traerProductos = () => pedir('/productos');
export const traerStock = () => pedir('/stock');
// estado vacío: todos
export const traerPedidos = (estado) => pedir(`/pedidos?estado=${encodeURIComponent(estado)}`);

// datos: { nombre, precio, descripcion, categoria }
export const crearProducto = (datos) => pedir('/productos', 'POST', datos);
export const editarProducto = (id, datos) => pedir(`/productos/${id}`, 'PUT', datos);
export const eliminarProducto = (id) => pedir(`/productos/${id}`, 'DELETE');

export const subirFoto = (id, archivo) => pedir(`/productos/${id}/foto`, 'PUT', undefined, archivo);
export const quitarFoto = (id) => pedir(`/productos/${id}/foto`, 'DELETE');

export const crearVariante = (productoId, nombre, stock, color = null) =>
  pedir('/stock', 'POST', { productoId, nombre, stock, color });
// datos: { nombre, stock, stockAnterior, color }
export const editarVariante = (varianteId, datos) => pedir(`/stock/${varianteId}`, 'PUT', datos);
export const quitarVariante = (varianteId) => pedir(`/stock/${varianteId}`, 'DELETE');

export const cambiarStock = (varianteId, cambio) =>
  pedir(`/stock/${varianteId}`, 'PATCH', { cambio });
