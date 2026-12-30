// formato.js: cómo se escriben los precios en toda la tienda. Ejemplo: 15000 -> "$ 15.000"

const formato = new Intl.NumberFormat('es-AR', {
  style: 'currency', currency: 'ARS', maximumFractionDigits: 0,
});

export const enPesos = (precio) => formato.format(precio);

// Pasa a minúsculas y saca las tildes: "Básica" y "basica" quedan iguales.
export const simplificar = (texto) =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

// La categoría se guarda como "Piel", pero en la tienda se muestra como "Skincare".
const NOMBRES = { Piel: 'Skincare', maquillaje: 'Maquillaje', novedades: 'Novedades' };
export const nombreDeCategoria = (categoria) => NOMBRES[categoria] ?? categoria ?? '';

const CONECTORES = new Set(['a', 'con', 'de', 'del', 'el', 'en', 'la', 'las', 'los', 'para', 'por', 'y']);

// Solo para mostrar: "LABIAL EN BARRA 3 U" -> "Labial en Barra 3 u". Las palabras que no
// están enteras en mayúsculas se dejan como vienen.
export const nombreParaMostrar = (nombre) =>
  nombre.replace(/\p{L}+/gu, (palabra, lugar) => {
    if (palabra !== palabra.toUpperCase()) return palabra;
    const minuscula = palabra.toLowerCase();
    // La "U" de unidades, después de un número: "12 U", "6U".
    if (palabra === 'U' && /\d\s*$/.test(nombre.slice(0, lugar))) return minuscula;
    if (palabra.length === 1) return lugar > 0 && CONECTORES.has(minuscula) ? minuscula : palabra;
    if (lugar > 0 && CONECTORES.has(minuscula)) return minuscula;
    return palabra[0] + minuscula.slice(1);
  });
