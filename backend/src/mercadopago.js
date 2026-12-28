// Todo lo que habla con Mercado Pago (API de Orders). Las pruebas pueden reemplazarlo.
const { MercadoPagoConfig, Order } = require('mercadopago');

// Un cliente por pedido: el SDK guarda las opciones de cada llamada dentro del cliente.
// Los tiempos son cortos porque el aviso de pago espera respuesta en 22 segundos.
const ordenes = () => new Order(new MercadoPagoConfig({
    accessToken: process.env.MP_ACCESS_TOKEN,
    options: { timeout: 8000, maxRetries: 1 }
}));

exports.crearOrden = (body, claveUnica) =>
    ordenes().create({ body, requestOptions: { idempotencyKey: claveUnica } });

exports.traerOrden = (id) => ordenes().get({ id });
