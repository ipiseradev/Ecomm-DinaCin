// productos-importar.js: el botón "Importar". Lee la planilla elegida,
// carga los productos que faltan y cuenta cómo salió.

import * as api from '../servicios/api.js';
import { ErrorArchivo, leerArchivo } from '../servicios/excel.js';
import { calcularFaltantes, leerPlanilla } from '../logica/importacion.js';
import { formatearNumero } from '../logica/inventario.js';
import { abrirVentana } from '../componentes/ventana.js';

const buscarId = (id) => document.getElementById(id);
const boton = buscarId('importar');
const elegirArchivo = buscarId('archivo-importar');
const ventana = buscarId('ventana-importar');
const barra = buscarId('progreso-importar');
const cerrar = ventana.querySelector('.cancelar');

let importando = false;
let pagina; // lo que presta productos.js: { cargar, traerCargados, mostrarTodos }

const contar = (cantidad, uno, varios) => `${formatearNumero(cantidad)} ${cantidad === 1 ? uno : varios}`;

async function importar(archivo) {
  if (importando) return;
  importando = true;
  boton.disabled = true;
  cerrar.disabled = true;
  mostrar('Importando productos', 'Leyendo el archivo…');
  barra.hidden = false;
  barra.removeAttribute('value'); // sin valor, la barra se mueve sola
  abrirVentana(ventana);

  let resultado;
  try {
    resultado = await cargarPlanilla(archivo);
  } catch (error) {
    if (!(error instanceof ErrorArchivo)) console.error(error);
    resultado = {
      titulo: 'No se pudo importar',
      texto: error instanceof ErrorArchivo ? error.message : 'Hubo un problema inesperado. Actualizá la lista y fijate qué se cargó.',
    };
  }

  importando = false;
  boton.disabled = false;
  cerrar.disabled = false;
  barra.hidden = true;
  mostrar(resultado.titulo, resultado.texto, resultado.avisos);
  if (!ventana.open) abrirVentana(ventana);
  cerrar.focus();
}

async function cargarPlanilla(archivo) {
  const { productos, problemas, sinUsar, hojasLeidas } = leerPlanilla(await leerArchivo(archivo));

  if (hojasLeidas === 0) {
    throw new ErrorArchivo('No encontramos las columnas. La planilla tiene que tener una fila con los títulos "Producto" y "Precio". También podés sumar "Talle o color", "Cantidad" y "Descripción".');
  }

  const avisos = [...problemas];
  if (sinUsar.length > 0) avisos.push(`Estas columnas no se importan: ${sinUsar.join(', ')}.`);
  if (productos.length === 0) {
    return { titulo: 'No se cargó nada', texto: 'No encontramos productos completos en la planilla.', avisos };
  }

  // Trae la lista al día para no repetir productos que ya están.
  if (!await pagina.cargar()) {
    throw new ErrorArchivo('No nos pudimos conectar, así que no se cargó nada. Revisá internet y volvé a importar el archivo.');
  }
  const { faltantes, yaEstaban } = calcularFaltantes(productos, pagina.traerCargados());

  const { nuevos, completados, corte, rechazados } = await guardar(faltantes);
  pagina.mostrarTodos();
  const listaAlDia = await pagina.cargar();

  const partes = [];
  if (nuevos > 0) partes.push(`Se ${nuevos === 1 ? 'cargó' : 'cargaron'} ${contar(nuevos, 'producto nuevo', 'productos nuevos')}.`);
  if (completados > 0) partes.push(`Se agregaron talles o colores a ${contar(completados, 'producto que ya estaba', 'productos que ya estaban')}.`);
  if (yaEstaban > 0) partes.push(`${contar(yaEstaban, 'producto ya estaba cargado y no se cambió', 'productos ya estaban cargados y no se cambiaron')}.`);
  if (corte) partes.push('Se cortó antes de terminar. Volvé a importar el mismo archivo: lo que ya se cargó no se repite.');
  if (!listaAlDia) partes.push('No pudimos actualizar la lista: tocá el botón de actualizar.');

  return {
    titulo: corte ? 'La importación quedó por la mitad' : nuevos + completados > 0 ? 'Listo, se importó el archivo' : 'No había nada nuevo para cargar',
    texto: partes.join(' '),
    avisos: [...rechazados, ...avisos],
  };
}

// Guarda de a uno, en orden. Si se corta la conexión, para ahí.
async function guardar(faltantes) {
  const resultado = { nuevos: 0, completados: 0, corte: false, rechazados: [] };

  for (const [i, producto] of faltantes.entries()) {
    buscarId('texto-importar').textContent =
      `Cargando ${formatearNumero(i + 1)} de ${contar(faltantes.length, 'producto', 'productos')}…`;
    barra.value = i / faltantes.length;

    try {
      let { id } = producto;
      if (id === null) {
        ({ id } = await api.crearProducto({
          nombre: producto.nombre, precio: producto.precio, descripcion: producto.descripcion || null,
        }));
        resultado.nuevos++;
      }
      for (const variante of producto.variantes) await api.crearVariante(id, variante.nombre, variante.stock);
      if (producto.id !== null) resultado.completados++;
    } catch (error) {
      if (error.dudoso) {
        resultado.corte = true;
        break;
      }
      resultado.rechazados.push(`"${producto.nombre}" no se cargó completo: ${error.message}.`);
    }
  }
  return resultado;
}

function mostrar(titulo, texto, avisos = []) {
  buscarId('titulo-importar').textContent = titulo;
  buscarId('texto-importar').textContent = texto;
  buscarId('avisos-importar').hidden = avisos.length === 0;
  buscarId('lista-avisos').replaceChildren(...avisos.map((aviso) => {
    const linea = document.createElement('li');
    linea.textContent = aviso;
    return linea;
  }));
}

export function iniciarImportar(prestado) {
  pagina = prestado;
  boton.addEventListener('click', () => elegirArchivo.click());
  elegirArchivo.addEventListener('change', () => {
    const [archivo] = elegirArchivo.files;
    if (archivo) importar(archivo);
    elegirArchivo.value = ''; // así se puede volver a elegir el mismo archivo
  });
  // Mientras importa, no deja cerrar la ventana y avisa si se quiere salir de la página.
  ventana.addEventListener('cancel', (evento) => { if (importando) evento.preventDefault(); });
  window.addEventListener('beforeunload', (evento) => {
    if (importando && !api.sesionVencida) evento.preventDefault();
  });
}
