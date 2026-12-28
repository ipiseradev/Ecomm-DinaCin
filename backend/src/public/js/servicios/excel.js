// excel.js: abre un archivo .xlsx o .csv y devuelve sus hojas como listas de filas.
// No sabe nada de productos. El archivo se lee en el navegador: no se sube a ningún lado.
//
// Un .xlsx es, por dentro, un .zip con archivos XML: uno por hoja y otro con los textos.

const TAMANO_MAXIMO = 10 * 1024 * 1024; // 10 MB

export class ErrorArchivo extends Error {}

/**
 * Cada fila tiene su número (el que se ve en Excel) y sus celdas (texto o número).
 * @typedef {{ nombre: string, filas: { numero: number, celdas: (string | number | undefined)[] }[] }} Hoja
 */

/** @returns {Promise<Hoja[]>} */
export async function leerArchivo(archivo) {
  if (archivo.size > TAMANO_MAXIMO) throw new ErrorArchivo('El archivo es demasiado grande (más de 10 MB).');

  let bytes;
  try {
    bytes = new Uint8Array(await archivo.arrayBuffer());
  } catch {
    throw new ErrorArchivo('No se pudo abrir el archivo. Fijate que siga en su lugar y probá de nuevo.');
  }

  const empiezaCon = (...codigos) => codigos.every((codigo, i) => bytes[i] === codigo);
  if (empiezaCon(0xd0, 0xcf, 0x11, 0xe0)) {
    throw new ErrorArchivo('Ese Excel es de un formato viejo (.xls) o tiene contraseña. Abrilo, elegí "Guardar como" y guardalo como "Libro de Excel (.xlsx)", sin contraseña.');
  }
  if (empiezaCon(0x50, 0x4b)) {
    try {
      return await leerXlsx(bytes);
    } catch {
      throw new ErrorArchivo('No se pudo leer el archivo. Puede estar dañado o no ser un Excel (.xlsx).');
    }
  }
  if (/\.(csv|txt)$/i.test(archivo.name)) return [{ nombre: archivo.name, filas: leerCsv(decodificar(bytes)) }];
  throw new ErrorArchivo('Ese archivo no es un Excel. Elegí uno que termine en .xlsx o .csv.');
}

// ---------- .xlsx ----------

async function leerXlsx(bytes) {
  const zip = abrirZip(bytes);
  const libro = await zip.xml('xl/workbook.xml');
  const relaciones = await zip.xml('xl/_rels/workbook.xml.rels');

  const rutas = new Map(etiquetas(relaciones, 'Relationship').map((r) => {
    const destino = r.getAttribute('Target');
    return [r.getAttribute('Id'), destino.startsWith('/') ? destino.slice(1) : `xl/${destino}`];
  }));

  // Los textos se guardan una sola vez, en un archivo aparte, y las celdas dicen cuál usar.
  const textos = zip.tiene('xl/sharedStrings.xml')
    ? etiquetas(await zip.xml('xl/sharedStrings.xml'), 'si').map(leerTexto)
    : [];

  const hojas = [];
  for (const hoja of etiquetas(libro, 'sheet')) {
    if ((hoja.getAttribute('state') ?? 'visible') !== 'visible') continue; // hojas ocultas
    const id = [...hoja.attributes].find((a) => a.localName === 'id' && a.namespaceURI).value;
    const ruta = rutas.get(id);
    if (!ruta.includes('worksheets/')) continue; // hojas que son solo un gráfico
    hojas.push({ nombre: hoja.getAttribute('name'), filas: leerHoja(await zip.xml(ruta), textos) });
  }
  return hojas;
}

function leerHoja(xml, textos) {
  let numero = 0;
  return etiquetas(xml, 'row').map((fila) => {
    numero = Number(fila.getAttribute('r')) || numero + 1;
    const celdas = [];
    let columna = -1;
    for (const celda of etiquetas(fila, 'c')) {
      const letras = celda.getAttribute('r')?.match(/^[A-Z]+/)?.[0];
      columna = letras ? numeroDeColumna(letras) : columna + 1;
      celdas[columna] = leerCelda(celda, textos);
    }
    return { numero, celdas };
  });
}

// "A" es 0, "B" es 1... "AA" es 26.
const numeroDeColumna = (letras) =>
  [...letras].reduce((total, letra) => total * 26 + letra.charCodeAt(0) - 64, 0) - 1;

function leerCelda(celda, textos) {
  const tipo = celda.getAttribute('t') ?? 'n';
  if (tipo === 'inlineStr') return leerTexto(celda);
  const valor = etiquetas(celda, 'v')[0]?.textContent;
  if (valor === undefined || valor === '') return undefined;
  if (tipo === 's') return textos[Number(valor)];
  return tipo === 'n' ? Number(valor) : valor;
}

// Un texto puede venir en pedazos si tiene partes en negrita o de otro color.
const leerTexto = (elemento) =>
  etiquetas(elemento, 't').filter((t) => t.parentElement.localName !== 'rPh').map((t) => t.textContent).join('');

const etiquetas = (xml, nombre) => [...xml.getElementsByTagNameNS('*', nombre)];

// ---------- .zip ----------

function abrirZip(bytes) {
  const datos = new DataView(bytes.buffer);
  // El índice del .zip está al final: se busca su marca de atrás para adelante.
  let fin = bytes.length - 22;
  while (datos.getUint32(fin, true) !== 0x06054b50) fin--;

  const archivos = new Map();
  let lugar = datos.getUint32(fin + 16, true);
  for (let i = datos.getUint16(fin + 10, true); i > 0; i--) {
    const largoNombre = datos.getUint16(lugar + 28, true);
    const nombre = new TextDecoder().decode(bytes.subarray(lugar + 46, lugar + 46 + largoNombre));
    archivos.set(nombre, {
      comprimido: datos.getUint16(lugar + 10, true) === 8,
      largo: datos.getUint32(lugar + 20, true),
      inicio: datos.getUint32(lugar + 42, true),
    });
    lugar += 46 + largoNombre + datos.getUint16(lugar + 30, true) + datos.getUint16(lugar + 32, true);
  }

  async function xml(nombre) {
    const { comprimido, largo, inicio } = archivos.get(nombre);
    const desde = inicio + 30 + datos.getUint16(inicio + 26, true) + datos.getUint16(inicio + 28, true);
    let contenido = new Blob([bytes.subarray(desde, desde + largo)]).stream();
    if (comprimido) contenido = contenido.pipeThrough(new DecompressionStream('deflate-raw'));
    const documento = new DOMParser().parseFromString(await new Response(contenido).text(), 'application/xml');
    if (documento.querySelector('parsererror')) throw new Error('XML inválido');
    return documento;
  }

  return { xml, tiene: (nombre) => archivos.has(nombre) };
}

// ---------- .csv ----------

// Excel en español a veces guarda los .csv con una codificación vieja: sin esto, se rompen las tildes.
function decodificar(bytes) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

function leerCsv(texto) {
  const primera = texto.split(/\r?\n/, 1)[0];
  const cuantos = (separador) => primera.split(separador).length;
  const separador = [';', '\t', ','].sort((a, b) => cuantos(b) - cuantos(a))[0];

  const filas = [];
  let celdas = [];
  let celda = '';
  let entreComillas = false;
  const cerrarCelda = () => { celdas.push(celda); celda = ''; };
  const cerrarFila = () => { cerrarCelda(); filas.push({ numero: filas.length + 1, celdas }); celdas = []; };

  for (let i = 0; i < texto.length; i++) {
    const letra = texto[i];
    if (entreComillas) {
      if (letra !== '"') celda += letra;
      else if (texto[i + 1] === '"') { celda += '"'; i++; } // dos comillas seguidas son una comilla
      else entreComillas = false;
    } else if (letra === '"' && celda === '') entreComillas = true;
    else if (letra === separador) cerrarCelda();
    else if (letra === '\n') cerrarFila();
    else if (letra !== '\r') celda += letra;
  }
  if (celda !== '' || celdas.length > 0) cerrarFila();
  return filas;
}
