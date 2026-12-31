// El correo que avisa de cada compra pagada en la web. Va por Gmail.
// Nada de acá puede frenar un pago: cualquier problema solo se registra.
const pool = require('./db');

const VARIABLES = ['GMAIL_USER', 'GMAIL_APP_PASSWORD', 'MAIL_AVISOS'];

const enPesos = (numero) => `$${numero.toLocaleString('es-AR')}`;

const enHoraArgentina = (fecha) => new Intl.DateTimeFormat('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires',
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
}).format(fecha);

// pedido: la fila de "pedidos". items: las filas de "pedido_items"
function armarCorreo(pedido, items) {
    const productos = items.map((item) => {
        const color = item.variante ? ` - Color: ${item.variante}` : '';
        return `- ${item.cantidad} x ${item.nombre}${color} (${enPesos(item.precio)} c/u): ${enPesos(item.precio * item.cantidad)}`;
    });
    return {
        subject: `Nueva compra en la web - Pedido #${pedido.id} - ${enPesos(pedido.total)}`,
        text: [
            'Se pagó una compra en la web con Mercado Pago.',
            '',
            `Pedido #${pedido.id} (código ${pedido.referencia.slice(0, 8).toUpperCase()})`,
            `Fecha y hora (Argentina): ${enHoraArgentina(pedido.pagado_en)}`,
            '',
            'Productos:',
            ...productos,
            '',
            `Total pagado: ${enPesos(pedido.total)}`,
            '',
            'Datos del cliente:',
            `Nombre: ${pedido.nombre}`,
            `Teléfono: ${pedido.telefono}`,
            `Email: ${pedido.email}`,
            ...(pedido.sin_stock
                ? ['', 'ATENCIÓN: se cobró pero no alcanzaba el stock. Revisá este pedido.']
                : [])
        ].join('\n')
    };
}

async function enviar(correo) {
    const faltan = VARIABLES.filter((nombre) => !process.env[nombre]);
    if (faltan.length > 0) throw new Error(`Faltan variables en el .env: ${faltan.join(', ')}`);

    // Se carga recién acá: si no está instalado, falla el correo y no el servidor
    const nodemailer = require('nodemailer');
    const transporte = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.GMAIL_USER,
            pass: process.env.GMAIL_APP_PASSWORD.replace(/\s/g, '') // Google la muestra con espacios
        },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 20000
    });
    await transporte.sendMail({ from: process.env.GMAIL_USER, to: process.env.MAIL_AVISOS, ...correo });
}

// Se llama una vez por pedido, cuando pasa a pagado. Nunca lanza un error
async function avisarCompra(referencia) {
    try {
        const { rows: [pedido] } = await pool.query('SELECT * FROM pedidos WHERE referencia = $1', [referencia]);
        const { rows: items } = await pool.query(
            'SELECT nombre, variante, cantidad, precio FROM pedido_items WHERE pedido_id = $1 ORDER BY id',
            [pedido.id]
        );
        await enviar(armarCorreo(pedido, items));
    } catch (error) {
        console.error(`No se pudo enviar el aviso de la compra ${referencia}: ${error.message}`);
    }
}

module.exports = { armarCorreo, enviar, avisarCompra };
