// stock.js: cuántas unidades hay de un producto o de uno de sus colores.

export const tieneColores = (producto) => producto.colores?.length > 0;

export const colorElegido = (producto, varianteId) =>
  producto.colores?.find((color) => color.id === varianteId) ?? null;

// null: esa combinación no existe (falta elegir el color, o ese color ya no está).
export function stockDe(producto, varianteId = null) {
  if (tieneColores(producto)) return colorElegido(producto, varianteId)?.stock ?? null;
  return varianteId === null ? producto.stock : null;
}
