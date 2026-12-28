const router = require('express').Router();
const { MercadoPagoConfig, Preference } = require('mercadopago');
const pool = require('../db');

const mpClient = new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN });

router.post('/preferencia', async (req, res) => {
    const { productoId, cantidad } = req.body ?? {};
    if (!Number.isInteger(productoId) || !Number.isInteger(cantidad) || cantidad < 1) {
        return res.status(400).json({ error: "productoId y cantidad son requeridos" });
    }

    const { rows } = await pool.query('SELECT * FROM productos WHERE id = $1', [productoId]);
    if (rows.length === 0) return res.status(404).json({ error: "Producto no encontrado" });

    const producto = rows[0];
    const preference = await new Preference(mpClient).create({
        body: {
            items: [{
                id: String(producto.id),
                title: producto.nombre,
                quantity: cantidad,
                unit_price: producto.precio,
                currency_id: 'ARS'
            }]
        }
    });

    res.status(201).json({ url: preference.init_point });
});

module.exports = router;