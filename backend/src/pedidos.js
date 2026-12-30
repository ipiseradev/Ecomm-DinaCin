// Los pedidos en la base: crearlos y aplicarles lo que informa Mercado Pago.
const { randomUUID } = require('crypto');
const pool = require('./db');
const { consultarProductos } = require('./variantes');

async function enTransaccion(tarea) {
    const cliente = await pool.connect();
    try {
        await cliente.query('BEGIN');
        const resultado = await tarea(cliente);
        await cliente.query('COMMIT');
        return resultado;
    } catch (error) {
        await cliente.query('ROLLBACK');
        throw error;
    } finally {
        cliente.release();
    }
}

// Precio, stock y colores salen siempre de la base
async function buscarProductos(ids) {
    const { rows } = await pool.query(consultarProductos('WHERE p.id = ANY($1::int[])'), [ids]);
    return rows;
}

function crearPedido({ nombre, telefono, email }, lineas, total) {
    const referencia = randomUUID();
    return enTransaccion(async (db) => {
        const { rows } = await db.query(
            'INSERT INTO pedidos (referencia, nombre, telefono, email, total) VALUES ($1, $2, $3, $4, $5) RETURNING id',
            [referencia, nombre, telefono, email, total]
        );
        for (const linea of lineas) {
            await db.query(
                `INSERT INTO pedido_items (pedido_id, producto_id, nombre, precio, cantidad, variante_id, variante)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                [rows[0].id, linea.id, linea.nombre, linea.precio, linea.cantidad,
                    linea.color?.id ?? null, linea.color?.nombre ?? null]
            );
        }
        return { id: rows[0].id, referencia };
    });
}

const guardarOrden = (id, ordenId) =>
    pool.query('UPDATE pedidos SET mp_order_id = $2 WHERE id = $1', [id, ordenId]);

const marcarError = (id) => pool.query("UPDATE pedidos SET estado = 'error' WHERE id = $1", [id]);

// Descuenta del color comprado. Sin color (producto sin colores), primero de la variante
// con más stock. Devuelve false si no alcanzó.
async function descontarStock(db, pedidoId) {
    const { rows: items } = await db.query(
        `SELECT producto_id, cantidad, variante_id, variante FROM pedido_items
         WHERE pedido_id = $1 ORDER BY producto_id, variante_id`,
        [pedidoId]
    );
    let alcanzo = true;

    for (const item of items) {
        // Si el color se quitó después de la compra, no se descuenta de otro
        const { rows: variantes } = item.variante === null
            ? await db.query('SELECT id, stock FROM variantes WHERE producto_id = $1 ORDER BY id FOR UPDATE',
                [item.producto_id])
            : await db.query('SELECT id, stock FROM variantes WHERE id = $1 FOR UPDATE', [item.variante_id]);

        let faltan = item.cantidad;
        for (const variante of variantes.sort((a, b) => b.stock - a.stock)) {
            const saco = Math.min(faltan, variante.stock);
            if (saco === 0) continue;
            await db.query('UPDATE variantes SET stock = stock - $1 WHERE id = $2', [saco, variante.id]);
            faltan -= saco;
        }
        if (faltan > 0) alcanzo = false;
    }
    return alcanzo;
}

const estaPagada = (orden, total) =>
    orden.status === 'processed' &&
    orden.status_detail === 'accredited' &&
    Number(orden.total_amount) === total &&
    (orden.total_paid_amount === undefined || Number(orden.total_paid_amount) >= total) &&
    (orden.currency === undefined || orden.currency === 'ARS');

const ESTADOS_FINALES = {
    failed: 'rechazado', canceled: 'rechazado', expired: 'rechazado',
    refunded: 'devuelto', charged_back: 'devuelto'
};

// "orden" es la que se le consultó a Mercado Pago, nunca lo que llegó en el aviso.
// Se puede llamar muchas veces con la misma: el stock se descuenta una sola.
function aplicarOrden(orden) {
    return enTransaccion(async (db) => {
        // FOR UPDATE: si llegan dos avisos juntos, el segundo espera a que termine el primero
        const { rows } = await db.query(
            'SELECT * FROM pedidos WHERE referencia = $1 FOR UPDATE',
            [orden.external_reference]
        );
        const pedido = rows[0];
        if (!pedido || (pedido.mp_order_id && pedido.mp_order_id !== orden.id)) return 'desconocido';

        await db.query(
            'UPDATE pedidos SET mp_order_id = $2, mp_estado = $3, mp_detalle = $4 WHERE id = $1',
            [pedido.id, orden.id, orden.status, orden.status_detail]
        );

        if (estaPagada(orden, pedido.total)) {
            if (pedido.pagado_en) return 'repetido';
            const alcanzo = await descontarStock(db, pedido.id);
            await db.query(
                "UPDATE pedidos SET estado = 'pagado', pagado_en = now(), sin_stock = $2 WHERE id = $1",
                [pedido.id, !alcanzo]
            );
            if (!alcanzo) console.warn(`Pedido ${pedido.id}: se cobró pero no alcanzaba el stock. Revisalo.`);
            return 'pagado';
        }

        const final = ESTADOS_FINALES[orden.status];
        // Un pedido pagado solo puede pasar a devuelto. El stock no se repone solo
        if (final && (!pedido.pagado_en || final === 'devuelto')) {
            await db.query('UPDATE pedidos SET estado = $2 WHERE id = $1', [pedido.id, final]);
        } else if (orden.status === 'processed' && !pedido.pagado_en) {
            console.warn(`Pedido ${pedido.id}: la orden no coincide con el pedido. No se marcó pagado.`);
        }
        return 'actualizado';
    });
}

// Los mismos que acepta la base (ver db/pedidos.sql)
const ESTADOS = ['pendiente', 'pagado', 'rechazado', 'devuelto', 'error'];
const MAXIMO_EN_LISTA = 200;

// Para el panel, los más nuevos primero. Con estado vacío vienen todos
async function listarPedidos(estado) {
    const { rows } = await pool.query(
        `SELECT p.id, p.referencia, p.nombre, p.telefono, p.email, p.total, p.estado,
                p.sin_stock, p.creado_en,
                COALESCE(
                    json_agg(json_build_object('nombre', i.nombre, 'variante', i.variante, 'cantidad', i.cantidad, 'precio', i.precio)
                             ORDER BY i.id) FILTER (WHERE i.id IS NOT NULL),
                    '[]'
                ) AS items
         FROM pedidos p LEFT JOIN pedido_items i ON i.pedido_id = p.id
         WHERE $1 = '' OR p.estado = $1
         GROUP BY p.id
         ORDER BY p.creado_en DESC, p.id DESC
         LIMIT $2`,
        [estado, MAXIMO_EN_LISTA]
    );
    return rows;
}

module.exports = {
    ESTADOS, buscarProductos, crearPedido, guardarOrden, marcarError, aplicarOrden, listarPedidos
};
