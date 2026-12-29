// api.js: lo único que habla con el backend.

const ESPERA_MAXIMA = 10000; // 10 segundos

// Devuelve [{ id, nombre, precio, descripcion, categoria, foto, disponible, variantes }].
// categoria y foto son null si no tiene. Si algo falla, lanza un error.
export async function traerProductos() {
  const respuesta = await fetch('/productos', { signal: AbortSignal.timeout(ESPERA_MAXIMA) });
  if (!respuesta.ok) throw new Error(`El servidor respondió ${respuesta.status}`);
  return respuesta.json();
}
