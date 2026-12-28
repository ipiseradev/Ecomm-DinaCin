const router = require('express').Router();
const pool = require('../db');
const { requireAdmin } = require('../middleware/auth');

router.use(requireAdmin); // todo /stock necesita sesión

// Ver todo el stock
router.get('/', async (req, res) => {
    const { rows } = await pool.query(`
        SELECT p.id AS producto_id, p.nombre AS producto, p.precio,
               v.id AS variante_id, v.nombre AS variante, v.stock
        FROM productos p
        LEFT JOIN variantes v ON v.producto_id = p.id
        ORDER BY p.nombre, v.nombre
    `);
    res.json(rows);
});

// Agregar una variante
router.post('/', async (req, res) => {
    const { productoId, nombre, stock = 0 } = req.body ?? {};
    if (!Number.isInteger(productoId) || !Number.isInteger(stock) || stock < 0) {
        return res.status(400).json({ error: "Datos inválidos" });
    }

    try {
        const { rows } = await pool.query(
            'INSERT INTO variantes (producto_id, nombre, stock) VALUES ($1, $2, $3) RETURNING *',
            [productoId, nombre || 'Unico', stock]
        );
        res.status(201).json(rows[0]);
    } catch (error) {
        if (error.code === '23505') return res.status(409).json({ error: "Esa variante ya existe" });
        if (error.code === '23503') return res.status(404).json({ error: "Producto no encontrado" });
        throw error;
    }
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