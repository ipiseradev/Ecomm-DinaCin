const router = require('express').Router();
const pool = require('../db');
const { requireAdmin } = require('../middleware/auth');
const CATEGORIAS = require('../categorias');

const noEncontrado = (res) => res.status(404).json({ error: "Producto no encontrado" });
const datosInvalidos = (res) => res.status(400).json({ error: "Nombre y precio son requeridos" });

// La categoría es opcional: vacía quiere decir "sin categoría"
const categoriaValida = (categoria) => !categoria || CATEGORIAS.includes(categoria);
const categoriaInvalida = (res) => res.status(400).json({ error: "Esa categoría no existe" });

router.get('/', async (req, res) => {
    const { rows } = await pool.query('SELECT * FROM productos ORDER BY id');
    res.json(rows);
});

router.get('/:id', async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return noEncontrado(res);

    const { rows } = await pool.query('SELECT * FROM productos WHERE id = $1', [id]);
    if (rows.length === 0) return noEncontrado(res);
    res.json(rows[0]);
});

router.post('/', requireAdmin, async (req, res) => {
    const { nombre, precio, descripcion, categoria } = req.body ?? {};
    if (!nombre || typeof precio !== 'number') return datosInvalidos(res);
    if (!categoriaValida(categoria)) return categoriaInvalida(res);

    const { rows } = await pool.query(
        'INSERT INTO productos (nombre, precio, descripcion, categoria) VALUES ($1, $2, $3, $4) RETURNING *',
        [nombre, precio, descripcion, categoria || null]
    );
    res.status(201).json(rows[0]);
});

router.put('/:id', requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return noEncontrado(res);

    const { nombre, precio, descripcion, categoria } = req.body ?? {};
    if (!nombre || typeof precio !== 'number') return datosInvalidos(res);
    if (!categoriaValida(categoria)) return categoriaInvalida(res);

    // Si el pedido no trae categoría, se conserva la que tenía
    const { rows } = await pool.query(
        `UPDATE productos SET nombre = $1, precio = $2, descripcion = $3,
                categoria = CASE WHEN $5::boolean THEN $6::varchar ELSE categoria END
         WHERE id = $4 RETURNING *`,
        [nombre, precio, descripcion, id, categoria !== undefined, categoria || null]
    );
    if (rows.length === 0) return noEncontrado(res);
    res.json(rows[0]);
});

router.delete('/:id', requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return noEncontrado(res);

    const { rowCount } = await pool.query('DELETE FROM productos WHERE id = $1', [id]);
    if (rowCount === 0) return noEncontrado(res);
    res.status(204).send();
});

module.exports = router;