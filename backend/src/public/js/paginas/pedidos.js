// pedidos.js: la página Pedidos. Solo muestra: desde acá no se cambia nada.
// Los datos de quien compra se escriben siempre con textContent: así, si alguien pone
// código en su nombre, se ve como texto y nunca se ejecuta.

import * as api from '../servicios/api.js';
import { formatearPrecio } from '../logica/inventario.js';
import { mostrarError, mostrarExito } from '../componentes/mensajes.js';

// El color reutiliza los del stock: verde, amarillo y rojo.
const ESTADOS = {
  pagado: { texto: 'Pagado', color: 'disponible' },
  pendiente: { texto: 'Pendiente de pago', color: 'bajo' },
  rechazado: { texto: 'Rechazado', color: 'sin' },
  devuelto: { texto: 'Devuelto', color: 'devuelto' },
  error: { texto: 'No se pudo iniciar', color: 'sin' },
};

const fecha = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  day: '2-digit', month: '2-digit', year: 'numeric',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

const buscarId = (id) => document.getElementById(id);
const lista = buscarId('lista-pedidos');
const filtro = buscarId('filtro-pedidos');
const resumen = buscarId('resumen-pedidos');
const vacio = buscarId('sin-pedidos');
const actualizar = buscarId('actualizar-pedidos');

let ultimaCarga = 0;

function armarPedido(pedido) {
  const tarjeta = buscarId('molde-pedido').content.cloneNode(true).firstElementChild;
  const poner = (clase, texto) => { tarjeta.querySelector(clase).textContent = texto; };
  const estado = ESTADOS[pedido.estado] ?? { texto: pedido.estado, color: 'devuelto' };

  poner('.pedido-numero', `Pedido #${pedido.id}`);
  poner('.pedido-fecha', `${fecha.format(new Date(pedido.creado_en))} h`);
  // Es el número que ve quien compra al volver de Mercado Pago.
  poner('.pedido-codigo', `Código ${pedido.referencia.slice(0, 8).toUpperCase()}`);
  poner('.estado', estado.texto);
  tarjeta.querySelector('.estado').classList.add(estado.color);
  poner('.pedido-total', formatearPrecio(pedido.total));

  tarjeta.classList.toggle('sin-stock', pedido.sin_stock);
  tarjeta.querySelector('.pedido-alerta').hidden = !pedido.sin_stock;

  tarjeta.querySelector('.pedido-items').replaceChildren(...pedido.items.map((item) => {
    const linea = document.createElement('li');
    const producto = document.createElement('span');
    const importe = document.createElement('span');
    producto.textContent = `${item.cantidad} × ${item.nombre}${item.variante ? ` - ${item.variante}` : ''}`;
    importe.textContent = formatearPrecio(item.precio * item.cantidad);
    linea.append(producto, importe);
    return linea;
  }));

  poner('.comprador-nombre', pedido.nombre);
  poner('.comprador-email', pedido.email);
  const telefono = tarjeta.querySelector('.comprador-telefono');
  telefono.textContent = pedido.telefono;
  telefono.href = `tel:${pedido.telefono.replace(/\D/g, '')}`;
  return tarjeta;
}

// Devuelve true si pudo cargar.
async function cargar() {
  const estaCarga = ++ultimaCarga;
  actualizar.disabled = true;
  resumen.textContent = 'Cargando…';
  vacio.hidden = true;
  lista.replaceChildren(); // para no mostrar la lista de otro filtro mientras llega
  try {
    const pedidos = await api.traerPedidos(filtro.value);
    if (estaCarga !== ultimaCarga) return false; // ya se pidió otra más nueva
    lista.replaceChildren(...pedidos.map(armarPedido));
    resumen.textContent = `${pedidos.length} ${pedidos.length === 1 ? 'pedido' : 'pedidos'}`;
    vacio.textContent = filtro.value ? 'No hay pedidos con ese estado.' : 'Todavía no hay pedidos.';
    vacio.hidden = pedidos.length > 0;
    return true;
  } catch (error) {
    if (estaCarga !== ultimaCarga) return false;
    resumen.textContent = '';
    vacio.textContent = 'No pudimos cargar los pedidos.';
    vacio.hidden = false;
    mostrarError(error.message, { texto: 'Reintentar', alTocar: cargar });
    return false;
  } finally {
    if (estaCarga === ultimaCarga) actualizar.disabled = false;
  }
}

export function iniciarPedidos() {
  filtro.addEventListener('change', cargar);
  actualizar.addEventListener('click', async () => {
    if (await cargar()) mostrarExito('Lista actualizada.');
  });
  return { mostrar: cargar }; // se vuelve a pedir cada vez que se entra a la página
}
