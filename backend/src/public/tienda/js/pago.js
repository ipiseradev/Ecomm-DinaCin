// pago.js: "Pagar con Mercado Pago". Pide los datos del comprador y manda al servidor
// solo el id y la cantidad de cada producto: los precios los calcula el servidor.

export const CLAVE_PEDIDO = 'dinas-cin-pedido'; // para vaciar el carrito al volver

const buscarId = (id) => document.getElementById(id);
const formulario = buscarId('form-pago');
const abrir = buscarId('pagar');
const enviar = buscarId('pagar-enviar');
const aviso = buscarId('pago-error');

let disponible = false;
let hayProductos = false;

function mostrar() {
  abrir.hidden = !(disponible && hayProductos);
  if (abrir.hidden) formulario.hidden = true;
  abrir.setAttribute('aria-expanded', !formulario.hidden);
}

// Lo llama el carrito cada vez que se dibuja.
export function actualizarPago(hay) {
  hayProductos = hay;
  mostrar();
}

// "Comprar ahora" abre el formulario directo. Si no se puede pagar online, queda WhatsApp.
export function mostrarFormulario(si) {
  formulario.hidden = !si;
  aviso.textContent = '';
  mostrar();
}

function ocupado(si) {
  enviar.disabled = si;
  enviar.textContent = si ? 'Conectando…' : 'Ir a pagar';
}

async function pagar(lineas, directa) {
  const datos = new FormData(formulario);
  aviso.textContent = '';
  ocupado(true);
  try {
    const respuesta = await fetch('/pagos/ordenes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre: datos.get('nombre'),
        telefono: datos.get('telefono'),
        email: datos.get('email'),
        items: lineas.map(({ id, varianteId, cantidad }) => ({ id, varianteId, cantidad })),
      }),
      signal: AbortSignal.timeout(20000),
    });
    const cuerpo = await respuesta.json().catch(() => ({}));
    if (!respuesta.ok) throw new Error(cuerpo.error ?? 'No pudimos iniciar el pago. Probá de nuevo.');

    // Esta marca hace que al volver se vacíe el carrito. En "Comprar ahora" no va: el carrito no se compró.
    if (!directa) {
      try { localStorage.setItem(CLAVE_PEDIDO, cuerpo.pedido); } catch { /* el carrito no se vacía solo */ }
    }
    window.location.href = cuerpo.url;
  } catch (error) {
    // Los errores de red del navegador vienen en inglés: se reemplazan.
    aviso.textContent = error.name === 'Error' ? error.message : 'No pudimos conectar. Revisá tu internet y probá de nuevo.';
    ocupado(false);
    enviar.scrollIntoView({ block: 'nearest' }); // el mensaje y el botón quedan a la vista
  }
}

export async function iniciarPago(traerLineas, esDirecta) {
  abrir.addEventListener('click', () => {
    formulario.hidden = !formulario.hidden;
    mostrar();
    if (!formulario.hidden) {
      formulario.scrollIntoView({ block: 'nearest' });
      formulario.elements.nombre.focus({ preventScroll: true });
    }
  });
  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const lineas = traerLineas();
    if (lineas.length > 0) pagar(lineas, esDirecta());
  });
  // Si vuelve con "Atrás" desde Mercado Pago, el botón tiene que servir otra vez.
  window.addEventListener('pageshow', () => ocupado(false));

  try {
    const respuesta = await fetch('/pagos/disponible');
    disponible = respuesta.ok && (await respuesta.json()).disponible;
  } catch {
    disponible = false; // queda el pedido por WhatsApp
  }
  buscarId('franja-mp').hidden = !disponible; // solo se anuncia si se puede usar
  mostrar();
}
