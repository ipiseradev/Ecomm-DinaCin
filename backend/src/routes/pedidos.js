// Pedidos para el panel. Solo lectura y solo con sesión: tienen datos de quienes compran.
const router = require('express').Router();
const { requireAdmin } = require('../middleware/auth');
const { ESTADOS, listarPedidos } = require('../pedidos');

router.get('/', requireAdmin, async (req, res) => {
    const { estado = '' } = req.query;
    if (estado !== '' && !ESTADOS.includes(estado)) {
        return res.status(400).json({ error: 'Ese estado no existe' });
    }
    res.set('Cache-Control', 'no-store'); // que no queden guardados en el navegador
    res.json(await listarPedidos(estado));
});

module.exports = router;
