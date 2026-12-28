// api.js: lo único que habla con el backend.
// Si algo sale mal, siempre lanza un ErrorApi con un mensaje listo para mostrar.

const ESPERA_MAXIMA = 10000; // 10 segundos

export class ErrorApi extends Error {
  // estado: el código que respondió el servidor (0 si no hubo respuesta).
  // dudoso: true si no sabemos si el cambio llegó a guardarse.
  constructor(mensaje, estado, dudoso) {
    super(mensaje);
    this.estado = estado;
    this.dudoso = dudoso;
  }
}

async function pedir(ruta, metodo = 'GET', datos) {
  const guarda = metodo !== 'GET';
  let respuesta;
  let contenido;

  try {
    respuesta = await fetch(ruta, {
      method: metodo,
      headers: datos ? { 'Content-Type': 'application/json' } : {},
      body: datos ? JSON.stringify(datos) : undefined,
      signal: cortarDespuesDe(ESPERA_MAXIMA),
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

function cortarDespuesDe(milisegundos) {
  const control = new AbortController();
  setTimeout(() => control.abort(), milisegundos);
  return control.signal;
}

function leerJson(texto) {
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
}

export const traerStock = () => pedir('/stock');

export const crearProducto = (nombre, precio) =>
  pedir('/productos', 'POST', { nombre, precio });

export const crearVariante = (productoId, nombre, stock) =>
  pedir('/stock', 'POST', { productoId, nombre, stock });

export const cambiarStock = (varianteId, cambio) =>
  pedir(`/stock/${varianteId}`, 'PATCH', { cambio });
