// Manda un correo de ejemplo para revisar GMAIL_USER, GMAIL_APP_PASSWORD y MAIL_AVISOS.
// No toca pedidos ni stock. Desde backend/: node scripts/probar-correo.js
require('dotenv').config();
const { armarCorreo, enviar } = require('../src/correo');

const pedido = {
    id: 0, referencia: '00000000-prueba', total: 1000, pagado_en: new Date(),
    nombre: 'Prueba', telefono: '1100000000', email: 'prueba@example.com'
};
const correo = armarCorreo(pedido, [{ nombre: 'Producto de prueba', variante: null, cantidad: 1, precio: 1000 }]);

enviar({ ...correo, subject: `[PRUEBA] ${correo.subject}` })
    .then(() => console.log('Correo enviado. Revisá la casilla de MAIL_AVISOS.'))
    .catch((error) => {
        console.error('No se pudo enviar:', error.message);
        process.exitCode = 1;
    });
