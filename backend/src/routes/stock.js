const router = require('express').Router();
const pool = require('../db');
const { requireAdmin } = require('../middleware/auth');

router.use(requireAdmin); // todo /stock necesita sesión

// Ver todo el stock
router.get('/', async (req, res) => {
    const { rows } = await pool.query(`
        SELECT p.id AS producto_id, p.nombre AS producto, p.precio,
               v.id AS variante_id, v.nombre AS variante, v.stock, v.color
        FROM productos p
        LEFT JOIN variantes v ON v.producto_id = p.id
        ORDER BY p.nombre, v.nombre
    `);
    res.json(rows);
});

// El color del circulito es opcional: "#rrggbb", o vacío para deducirlo del nombre
const colorValido = (color) => color === null || /^#[0-9a-f]{6}$/.test(color);
const nombreValido = (nombre) => typeof nombre === 'string' && nombre.trim().length <= 60;
const cantidadValida = (n) => Number.isInteger(n) && n >= 0 && n <= 2147483647;

// Agregar una variante
router.post('/', async (req, res) => {
    const { productoId, nombre = '', stock = 0, color = null } = req.body ?? {};
    if (!Number.isInteger(productoId) || !cantidadValida(stock) || !nombreValido(nombre) || !colorValido(color)) {
        return res.status(400).json({ error: "Datos inválidos" });
    }

    try {
        const { rows } = await pool.query(
            'INSERT INTO variantes (producto_id, nombre, stock, color) VALUES ($1, $2, $3, $4) RETURNING *',
            [productoId, nombre.trim() || 'Unico', stock, color]
        );
        res.status(201).json(rows[0]);
    } catch (error) {
        if (error.code === '23505') return res.status(409).json({ error: "Esa variante ya existe" });
        if (error.code === '23503') return res.status(404).json({ error: "Producto no encontrado" });
        throw error;
    }
});

// Cambiar nombre, color y cantidad. "stockAnterior" es la cantidad que se veía al editar:
// si mientras tanto cambió (por ejemplo, una venta), no se pisa
router.put('/:id', async (req, res) => {
    const id = Number(req.params.id);
    const { nombre, stock, stockAnterior, color = null } = req.body ?? {};
    if (!Number.isInteger(id) || !nombreValido(nombre) || !cantidadValida(stock) ||
        !cantidadValida(stockAnterior) || !colorValido(color)) {
        return res.status(400).json({ error: "Datos inválidos" });
    }

    try {
        const { rows } = await pool.query(
            'UPDATE variantes SET nombre = $1, stock = $2, color = $3 WHERE id = $4 AND stock = $5 RETURNING *',
            [nombre.trim() || 'Unico', stock, color, id, stockAnterior]
        );
        if (rows.length > 0) return res.json(rows[0]);
    } catch (error) {
        if (error.code === '23505') return res.status(409).json({ error: "Ese color ya está cargado en este producto" });
        throw error;
    }
    const { rowCount } = await pool.query('SELECT 1 FROM variantes WHERE id = $1', [id]);
    if (rowCount === 0) return res.status(404).json({ error: "Ese color ya no existe" });
    res.status(412).json({ error: "La cantidad cambió mientras editabas" });
});

// Quitar un color junto con su stock
router.delete('/:id', async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: "Datos inválidos" });

    const { rowCount } = await pool.query('DELETE FROM variantes WHERE id = $1', [id]);
    if (rowCount === 0) return res.status(404).json({ error: "Ese color ya no existe" });
    res.status(204).send();
});

// Sumar o restar unidades
router.patch('/:id', async (req, res) => {
    const id = Number(req.params.id);
    const { cambio } = req.body ?? {};
    if (!Number.isInteger(id) || !Number.isInteger(cambio)) {
        return res.status(400).json({ error: "Datos inválidos" });
    }

    const { rows } = await pool.query(
        'UPDATE variantes SET stock = stock + $1 WHERE id = $2 AND stock + $1 >= 0 RETURNING *',
        [cambio, id]
    );
    if (rows.length === 0) return res.status(400).json({ error: "No existe o no alcanza el stock" });
    res.json(rows[0]);
});

module.exports = router;