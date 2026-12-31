// carrito-panel.js: el carrito en pantalla. Dibuja el panel y el número del ícono,
// y escucha los botones. Los datos están en carrito.js.

import {
  CANTIDAD_MAXIMA, ajustarAlStock, alCambiarEnOtraPestana, cambiarCantidad, cantidadDe, quitar, verArticulos,
} from './carrito.js';
import { enPesos, nombreParaMostrar } from './formato.js';
import { actualizarPago, iniciarPago, mostrarFormulario } from './pago.js';
import { finalizarPedido, sePuedeFinalizar } from './pedido.js';
import { colorElegido, stockDe } from './stock.js';
import { ponerImagen } from './tarjeta.js';

const buscarId = (id) => document.getElementById(id);
const panel = buscarId('carrito');
const lista = buscarId('carrito-lista');
const estado = buscarId('carrito-estado');
const reintentar = buscarId('carrito-reintentar');

let catalogo = null; // Map de id -> producto. null: todavía no llegaron los productos
let fallo = false;
let ajustes = { sacados: 0, recortados: 0 }; // lo que cambió al mirar el stock actual
// "Comprar ahora": { id, varianteId, cantidad }. Vive solo mientras el panel está abierto
// y nunca se guarda, así el carrito del cliente no cambia. null: el panel muestra el carrito.
let directa = null;

// Cuántas unidades se pueden llevar de ese producto y color.
function maximoDe(id, varianteId) {
  const producto = catalogo?.get(id);
  return producto ? Math.min(stockDe(producto, varianteId) ?? 0, CANTIDAD_MAXIMA) : 0;
}

// Une lo guardado (id, color y cantidad) con el nombre y el precio actuales.
function armarLineas(articulos = directa ? [directa] : verArticulos()) {
  if (catalogo === null) return [];
  return articulos
    .filter(({ id, varianteId }) => maximoDe(id, varianteId) > 0)
    .map(({ id, varianteId, cantidad }) => {
      const producto = catalogo.get(id);
      const color = colorElegido(producto, varianteId)?.nombre ?? null;
      const { nombre, precio, foto, categoria } = producto; // foto y categoría, solo para mostrar
      return { id, varianteId, foto, categoria, nombre, color, precio, cantidad, maximo: maximoDe(id, varianteId) };
    });
}

const sumarTotal = (lineas) => lineas.reduce((suma, { precio, cantidad }) => suma + precio * cantidad, 0);

// ---------- Dibujar ----------

function textoEstado(hayLineas) {
  if (catalogo === null && fallo) return 'No pudimos cargar los productos. Revisá tu conexión y probá de nuevo.';
  if (catalogo === null) return 'Cargando productos…';
  if (directa) return '';
  const { sacados, recortados } = ajustes;
  const partes = [];
  if (sacados === 1) partes.push('Sacamos un producto que ya no está disponible.');
  else if (sacados > 1) partes.push(`Sacamos ${sacados} productos que ya no están disponibles.`);
  if (recortados > 0) partes.push('Ajustamos cantidades a lo que queda en stock.');
  const aviso = partes.join(' ');
  return hayLineas ? aviso : `${aviso} Tu carrito está vacío.`.trim();
}

function dibujar() {
  const lineas = armarLineas();
  lista.replaceChildren(...lineas.map(armarLinea));
  buscarId('carrito-total').textContent = enPesos(sumarTotal(lineas));
  buscarId('carrito-resumen').hidden = lineas.length === 0;
  actualizarPago(lineas.length > 0);
  buscarId('titulo-carrito').textContent = directa ? 'Comprar ahora' : 'Tu carrito';
  buscarId('carrito-directa-nota').hidden = !directa;
  panel.classList.toggle('directa', directa !== null);

  const texto = textoEstado(lineas.length > 0);
  estado.textContent = texto;
  estado.hidden = texto === '';
  reintentar.hidden = !(catalogo === null && fallo);

  // Hasta que lleguen los productos, el número sale de lo guardado.
  const unidades = (catalogo === null ? verArticulos() : armarLineas(verArticulos()))
    .reduce((suma, { cantidad }) => suma + cantidad, 0);
  const numero = buscarId('carrito-unidades');
  numero.textContent = unidades;
  const etiqueta = `Carrito, ${unidades} ${unidades === 1 ? 'unidad' : 'unidades'}`;
  buscarId('abrir-carrito').setAttribute('aria-label', etiqueta);

}

function armarLinea({ id, varianteId, foto, categoria, nombre: original, color, precio, cantidad, maximo }) {
  const nombre = nombreParaMostrar(original); // el pedido por WhatsApp usa el original
  const linea = buscarId('molde-linea').content.cloneNode(true).firstElementChild;
  linea.dataset.id = id;
  linea.dataset.variante = varianteId ?? '';
  linea.querySelector('h3').textContent = nombre;
  ponerImagen(linea.querySelector('.imagen'), { foto, categoria }, ''); // el nombre ya está al lado
  const detalleColor = linea.querySelector('.linea-color');
  detalleColor.textContent = color ? `Color: ${nombreParaMostrar(color)}` : '';
  detalleColor.hidden = !color;
  linea.querySelector('.linea-precio').textContent = `${enPesos(precio)} c/u`;
  linea.querySelector('.cantidad').textContent = cantidad;
  linea.querySelector('.subtotal').textContent = enPesos(precio * cantidad);

  const completo = color ? `${nombre}, ${nombreParaMostrar(color)}` : nombre;
  const nombrar = (accion, texto) => {
    const boton = linea.querySelector(`[data-accion=${accion}]`);
    boton.setAttribute('aria-label', `${texto} ${completo}`);
    return boton;
  };
  nombrar('quitar', 'Quitar').hidden = directa !== null; // para dejarlo, se cierra el panel
  nombrar('restar', 'Restar una unidad de').disabled = cantidad === 1;
  nombrar('sumar', 'Sumar una unidad de').disabled = cantidad >= maximo;
  return linea;
}

// ---------- Botones del panel ----------

function tocarLinea(evento) {
  const boton = evento.target.closest('button');
  if (!boton) return;
  const fila = boton.closest('li');
  const id = Number(fila.dataset.id);
  const varianteId = fila.dataset.variante === '' ? null : Number(fila.dataset.variante);
  const { accion } = boton.dataset;

  const paso = accion === 'sumar' ? 1 : -1;
  if (directa) directa.cantidad = Math.min(Math.max(directa.cantidad + paso, 1), maximoDe(id, varianteId));
  else if (accion === 'quitar') quitar(id, varianteId);
  else cambiarCantidad(id, varianteId, cantidadDe(id, varianteId) + paso);
  dibujar();

  // Al redibujar se pierde el foco: se lo devuelve para quien usa el teclado.
  const linea = lista.querySelector(`[data-id="${id}"][data-variante="${varianteId ?? ''}"]`);
  const siguiente = linea?.querySelector(`[data-accion=${accion}]:enabled`)
    ?? linea?.querySelector('.cantidades button:enabled')
    ?? buscarId('cerrar-carrito');
  siguiente.focus();
}

function abrir() {
  dibujar();
  if (!panel.open) panel.showModal();
}

// ---------- Lo que usan los demás archivos ----------

// Suma unidades sin pasarse del stock. Devuelve false si no se pudo sumar ninguna.
export function agregarAlCarrito(id, varianteId = null, cantidad = 1) {
  const habia = cantidadDe(id, varianteId);
  const nueva = Math.min(habia + cantidad, maximoDe(id, varianteId));
  if (nueva <= habia) return false;
  cambiarCantidad(id, varianteId, nueva);
  dibujar();
  return true;
}

// Abre el mismo panel solo con ese producto, con los datos para pagar a la vista.
export function comprarAhora(id, varianteId = null, cantidad = 1) {
  const lleva = Math.min(cantidad, maximoDe(id, varianteId));
  if (lleva < 1) return;
  directa = { id, varianteId, cantidad: lleva };
  abrir();
  mostrarFormulario(true);
}

// Llegaron los productos: se actualizan los precios y se ajusta al stock.
export function usarCatalogo(productos) {
  catalogo = new Map(productos.map((producto) => [producto.id, producto]));
  ajustes = ajustarAlStock(({ id, varianteId }) => maximoDe(id, varianteId));
  dibujar();
}

export function avisarCarga(huboFalla) {
  fallo = huboFalla;
  dibujar();
}

export function iniciarCarrito(volverACargar) {
  buscarId('abrir-carrito').addEventListener('click', abrir);
  buscarId('cerrar-carrito').addEventListener('click', () => panel.close());
  buscarId('seguir-comprando').addEventListener('click', () => panel.close());
  panel.addEventListener('click', (evento) => {
    if (evento.target === panel) panel.close(); // tocó afuera del panel
  });
  panel.addEventListener('close', () => {
    mostrarFormulario(false); // la próxima vez abre el carrito; lo escrito queda en los campos
    if (directa) {
      directa = null;
      dibujar();
    } else {
      ajustes = { sacados: 0, recortados: 0 }; // el aviso se muestra una sola vez
    }
    // Si el botón que lo abrió ya no está (por ejemplo, el de la ficha), el foco va al carrito.
    requestAnimationFrame(() => {
      if (document.activeElement === document.body) buscarId('abrir-carrito').focus({ preventScroll: true });
    });
  });

  lista.addEventListener('click', tocarLinea);
  reintentar.addEventListener('click', volverACargar);

  const finalizar = buscarId('finalizar');
  finalizar.hidden = !sePuedeFinalizar();
  buscarId('nota-pedido').hidden = !sePuedeFinalizar();
  finalizar.addEventListener('click', () => {
    const lineas = armarLineas();
    if (lineas.length > 0) finalizarPedido(lineas, sumarTotal(lineas)); // no vacía el carrito
  });

  iniciarPago(() => armarLineas(), () => directa !== null);
  alCambiarEnOtraPestana(dibujar);
  dibujar();
}
