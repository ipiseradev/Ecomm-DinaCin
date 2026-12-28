const router = require('express').Router();
const { rateLimit } = require('express-rate-limit');
const { WebhookSignatureValidator, InvalidWebhookSignatureError } = require('mercadopago');
const mercadopago = require('../mercadopago');
const pedidos = require('../pedidos');

// Sin las tres variables no se ofrece pagar: un pago sin aviso no se podría confirmar
const configurado = () =>
    Boolean(process.env.MP_ACCESS_TOKEN && process.env.MP_WEBHOOK_SECRET && process.env.PUBLIC_URL);

router.get('/disponible', (req, res) => res.json({ disponible: configurado() }));

// ---------- Crear la orden ----------

const limiteDeOrdenes = rateLimit({
    windowMs: 1000 * 60 * 15,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Hiciste muchos intentos. Esperá unos minutos y probá de nuevo.' }
});

// Devuelve los datos limpios, o el mensaje de lo que está mal
function leerPedido(body) {
    const texto = (valor) => (typeof valor === 'string' ? valor.trim() : '');
    const nombre = texto(body?.nombre).replace(/\s+/g, ' ');
    const telefono = texto(body?.telefono).replace(/[\s()+-]/g, '');
    const email = texto(body?.email);
    const items = body?.items;

    if (nombre.length < 2 || nombre.length > 80) return { error: 'Escribí tu nombre' };
    if (!/^\d{8,15}$/.test(telefono)) return { error: 'Escribí tu teléfono con el código de área' };
    if (email.length > 128 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Revisá el email' };
    if (!Array.isArray(items) || items.length === 0 || items.length > 50) return { error: 'El carrito no es válido' };

    const cantidades = new Map();
    for (const item of items) {
        const { id, cantidad } = item ?? {};
        const validos = Number.isInteger(id) && id > 0 && id <= 2147483647 &&
            Number.isInteger(cantidad) && cantidad >= 1 && cantidad <= 99;
        if (!validos || cantidades.has(id)) return { error: 'El carrito no es válido' };
        cantidades.set(id, cantidad);
    }
    return { comprador: { nombre, telefono, email }, cantidades };
}

function armarOrden({ nombre, telefono, email }, lineas, total, referencia) {
    const base = process.env.PUBLIC_URL.replace(/\/+$/, '');
    const vuelta = (pagina) => `${base}/tienda/pago-${pagina}.html?pedido=${referencia}`;
    const pesos = (numero) => numero.toFixed(2);

    return {
        type: 'online',
        processing_mode: 'manual',
        external_reference: referencia,
        total_amount: pesos(total),
        description: 'Pedido en Dinas Cin',
        expiration_time: 'P1D',
        payer: { email, first_name: nombre, phone: { number: telefono } },
        items: lineas.map((linea) => ({
            external_code: String(linea.id),
            title: linea.nombre,
            quantity: linea.cantidad,
            unit_price: pesos(linea.precio)
        })),
        config: {
            online: {
                success_url: vuelta('aprobado'),
                pending_url: vuelta('pendiente'),
                failure_url: vuelta('rechazado'),
                // Volver solo a la tienda únicamente funciona con una dirección https
                ...(base.startsWith('https://') && { auto_return: 'all' })
            }
        }
    };
}

router.post('/ordenes', limiteDeOrdenes, async (req, res) => {
    if (!configurado()) return res.status(503).json({ error: 'El pago online no está disponible' });

    const { error, comprador, cantidades } = leerPedido(req.body);
    if (error) return res.status(400).json({ error });

    const productos = await pedidos.buscarProductos([...cantidades.keys()]);
    if (productos.length !== cantidades.size || productos.some((p) => p.precio <= 0)) {
        return res.status(409).json({ error: 'Algún producto ya no está disponible. Actualizá la página.' });
    }

    const lineas = productos.map((p) => ({ ...p, cantidad: cantidades.get(p.id) }));
    const faltan = lineas.filter((linea) => linea.cantidad > linea.stock);
    if (faltan.length > 0) {
        const detalle = faltan.map((p) => `${p.nombre} (quedan ${p.stock})`).join(', ');
        return res.status(409).json({ error: `No alcanza el stock de: ${detalle}. Podés consultarnos por WhatsApp.` });
    }

    const total = lineas.reduce((suma, linea) => suma + linea.precio * linea.cantidad, 0);
    const pedido = await pedidos.crearPedido(comprador, lineas, total);

    try {
        const orden = await mercadopago.crearOrden(
            armarOrden(comprador, lineas, total, pedido.referencia), pedido.referencia
        );
        if (!orden.id || !orden.checkout_url) throw new Error('Mercado Pago no devolvió el link de pago');
        await pedidos.guardarOrden(pedido.id, orden.id);
        res.status(201).json({ url: orden.checkout_url, pedido: pedido.referencia });
    } catch (fallo) {
        console.error(`Pedido ${pedido.id}: no se pudo crear la orden.`, fallo);
        await pedidos.marcarError(pedido.id);
        res.status(502).json({ error: 'No pudimos conectar con Mercado Pago. Probá de nuevo.' });
    }
});

// ---------- Aviso de Mercado Pago ----------

// La documentación no deja claro si el id se firma tal cual o en minúsculas: se aceptan las dos.
// Las dos exigen conocer la clave secreta
function firmaValida(req, dataId) {
    for (const id of new Set([dataId, dataId.toLowerCase()])) {
        try {
            WebhookSignatureValidator.validate({
                xSignature: req.get('x-signature'),
                xRequestId: req.get('x-request-id'),
                dataId: id,
                secret: process.env.MP_WEBHOOK_SECRET
            });
            return true;
        } catch (error) {
            if (!(error instanceof InvalidWebhookSignatureError)) throw error;
        }
    }
    return false;
}

router.post('/webhook', async (req, res) => {
    if (!configurado()) return res.sendStatus(503); // Mercado Pago vuelve a avisar más tarde

    const dataId = req.query['data.id'];
    if (typeof dataId !== 'string' || !/^[A-Za-z0-9]{1,64}$/.test(dataId) || !firmaValida(req, dataId)) {
        return res.sendStatus(401);
    }

    const tipo = req.query.type ?? req.body?.type;
    if (tipo !== 'order') return res.sendStatus(200); // otros avisos no se usan

    // El cuerpo no está firmado: solo sirve para recuperar las mayúsculas del mismo id
    const delCuerpo = req.body?.data?.id;
    const id = typeof delCuerpo === 'string' && delCuerpo.toLowerCase() === dataId.toLowerCase()
        ? delCuerpo : dataId;

    let orden;
    try {
        orden = await mercadopago.traerOrden(id);
    } catch (error) {
        // Un aviso de prueba del panel trae un id que no existe: no hace falta que lo repitan
        if (error.status === 404) return res.sendStatus(200);
        console.error('No se pudo consultar la orden', id, error);
        return res.sendStatus(502);
    }

    await pedidos.aplicarOrden(orden);
    res.sendStatus(200);
});

module.exports = router;
