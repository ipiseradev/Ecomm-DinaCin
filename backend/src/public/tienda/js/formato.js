// formato.js: cómo se escriben los precios en toda la tienda. Ejemplo: 15000 -> "$ 15.000"

const formato = new Intl.NumberFormat('es-AR', {
  style: 'currency', currency: 'ARS', maximumFractionDigits: 0,
});

export const enPesos = (precio) => formato.format(precio);
