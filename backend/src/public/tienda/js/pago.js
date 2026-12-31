// pago.js: "Pagar con Mercado Pago". Pide los datos del comprador y manda al servidor
// solo el id y la cantidad de cada producto: los precios los calcula el servidor.

export const CLAVE_PEDIDO = 'dinas-cin-pedido'; // para vaciar el carrito al volver

const buscarId = (id) => document.getElementById(id);
const formulario = buscarId('form-pago');
const abrir = buscarId('pagar');
const enviar = buscarId('pagar-enviar');
const aviso = buscarId('pago-error');
const panel = buscarId('carrito');
const DATOS = 'dinas-cin-datos'; // lo escrito, mientras dure la visita

// Lo mismo que exige el servidor, para avisar debajo de cada campo antes de enviar.
const CAMPOS = {
  nombre: (valor) => {
    const largo = valor.trim().replace(/\s+/g, ' ').length;
    return largo >= 2 && largo <= 80 ? '' : 'Escribí tu nombre';
  },
  telefono: (valor) => (/^\d{8,15}$/.test(valor.trim().replace(/[\s()+-]/g, '')) ? '' : 'Escribí tu teléfono con el código de área'),
  email: (valor) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor.trim()) ? '' : 'Revisá el email'),
};

let disponible = false;
let hayProductos = false;

function mostrar() {
  abrir.hidden = !(disponible && hayProductos);
  if (abrir.hidden) formulario.hidden = true;
  abrir.setAttribute('aria-expanded', !formulario.hidden);
  panel.classList.toggle('pagando', !formulario.hidden); // con los datos a la vista es una ventana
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
  enviar.textContent = si ? 'Conectando…' : 'Pagar con Mercado Pago';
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

function marcar(nombre) {
  const campo = formulario.elements[nombre];
  const problema = CAMPOS[nombre](campo.value);
  buscarId(`error-${nombre}`).textContent = problema;
  campo.setAttribute('aria-invalid', problema !== '');
  return problema === '';
}

// Devuelve true si está todo bien; si no, lleva al primer campo que falta.
function revisar() {
  const mal = Object.keys(CAMPOS).filter((nombre) => !marcar(nombre));
  if (mal.length > 0) formulario.elements[mal[0]].focus();
  return mal.length === 0;
}

// Los datos sobreviven a una recarga o a volver de Mercado Pago, hasta cerrar la pestaña.
function recordarDatos() {
  try {
    const guardado = JSON.parse(sessionStorage.getItem(DATOS)) ?? {};
    for (const nombre of Object.keys(CAMPOS)) formulario.elements[nombre].value = guardado[nombre] ?? '';
  } catch { /* quedan vacíos */ }
  formulario.addEventListener('input', ({ target }) => {
    if (target.getAttribute('aria-invalid') === 'true') marcar(target.name);
    try {
      sessionStorage.setItem(DATOS, JSON.stringify(Object.fromEntries(new FormData(formulario))));
    } catch { /* igual quedan escritos mientras no se recargue */ }
  });
}

export async function iniciarPago(traerLineas, esDirecta) {
  abrir.addEventListener('click', () => {
    formulario.hidden = !formulario.hidden;
    mostrar();
    if (!formulario.hidden) {
      // En el celular no: el teclado taparía el producto apenas se abre.
      if (window.matchMedia('(min-width: 800px)').matches) formulario.elements.nombre.focus({ preventScroll: true });
    }
  });
  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const lineas = traerLineas();
    if (!enviar.disabled && revisar() && lineas.length > 0) pagar(lineas, esDirecta());
  });
  recordarDatos();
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
