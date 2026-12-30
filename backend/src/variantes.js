// Los productos con su stock y sus colores. Lo usan la tienda (lista pública) y el pago.
//
// "Unico" es la variante que guarda el stock de un producto sin colores. Un producto tiene
// colores cuando alguna variante se llama de otra forma; en ese caso "Unico" solo cuenta
// como opción si todavía le quedan unidades.
const consultarProductos = (donde = '') => `
    SELECT p.*,
           COALESCE(SUM(v.stock), 0)::int AS stock,
           COALESCE(bool_or(v.stock > 0), false) AS disponible,
           CASE WHEN bool_or(v.nombre <> 'Unico') THEN
               json_agg(json_build_object('id', v.id, 'nombre', v.nombre, 'color', v.color, 'stock', v.stock)
                        ORDER BY v.nombre) FILTER (WHERE v.nombre <> 'Unico' OR v.stock > 0)
           ELSE '[]'::json END AS colores
    FROM productos p LEFT JOIN variantes v ON v.producto_id = p.id
    ${donde}
    GROUP BY p.id
    ORDER BY p.id`;

module.exports = { consultarProductos };
