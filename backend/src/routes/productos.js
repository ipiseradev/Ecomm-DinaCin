const express = require('express');
const router = express.Router();
const pool = require('../db');
const { guardarFoto, borrarFoto } = require('../fotos');
const { requireAdmin } = require('../middleware/auth');
const CATEGORIAS = require('../categorias');

const noEncontrado = (res) => res.status(404).json({ error: "Producto no encontrado" });
const datosInvalidos = (res) => res.status(400).json({ error: "Nombre y precio son requeridos" });

// La categoría es opcional: vacía quiere decir "sin categoría"
const categoriaValida = (categoria) => !categoria || CATEGORIAS.includes(categoria);
const categoriaInvalida = (res) => res.status(400).json({ error: "Esa categoría no existe" });

router.get('/', async (req, res) => {
    // La lista es pública: dice si hay stock y qué variantes, nunca las cantidades
    const { rows } = await pool.query(`
        SELECT p.*,
               COALESCE(bool_or(v.stock > 0), false) AS disponible,
               COALESCE(
                   array_agg(v.nombre ORDER BY v.nombre) FILTER (WHERE v.stock > 0),
                   array_agg(v.nombre ORDER BY v.nombre) FILTER (WHERE v.id IS NOT NULL),
                   '{}'
               ) AS variantes
        FROM productos p LEFT JOIN variantes v ON v.producto_id = p.id
        GROUP BY p.id
        ORDER BY p.id
    `);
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

    const { rows } = await pool.query('DELETE FROM productos WHERE id = $1 RETURNING *', [id]);
    if (rows.length === 0) return noEncontrado(res);
    await borrarFoto(rows[0].foto);
    res.status(204).send();
});

// ---------- Foto ----------

// Cambia la foto y devuelve el producto junto con la foto que tenía antes
async function cambiarFoto(id, foto) {
    const { rows } = await pool.query(
        `UPDATE productos p SET foto = $1
         FROM (SELECT id, foto FROM productos WHERE id = $2 FOR UPDATE) antes
         WHERE p.id = antes.id
         RETURNING p.*, antes.foto AS anterior`,
        [foto, id]
    );
    if (rows.length === 0) return null;
    const { anterior, ...producto } = rows[0];
    return { producto, anterior };
}

// El archivo llega tal cual en el cuerpo. Se lee recién después de revisar la sesión
const leerImagen = express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '12mb' });

router.put('/:id/foto', requireAdmin, leerImagen, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return noEncontrado(res);

    const foto = Buffer.isBuffer(req.body) ? await guardarFoto(req.body) : null;
    if (!foto) return res.status(415).json({ error: "Ese archivo no sirve. Elegí una foto JPG, PNG o WebP." });

    let cambio;
    try {
        cambio = await cambiarFoto(id, foto);
    } catch (error) {
        await borrarFoto(foto); // no quedó anotada en ningún producto
        throw error;
    }
    if (!cambio) {
        await borrarFoto(foto);
        return noEncontrado(res);
    }
    await borrarFoto(cambio.anterior);
    res.json(cambio.producto);
});

router.delete('/:id/foto', requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return noEncontrado(res);

    const cambio = await cambiarFoto(id, null);
    if (!cambio) return noEncontrado(res);
    await borrarFoto(cambio.anterior);
    res.status(204).send();
});

module.exports = router;