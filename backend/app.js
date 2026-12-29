require('dotenv').config();   // siempre primero
const express = require('express');
const session = require('express-session');
const { protegerPanel } = require('./src/middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

// Sin estos dos datos el login no puede funcionar: mejor avisar que arrancar a medias
for (const nombre of ['ADMIN_PASSWORD', 'SESSION_SECRET']) {
    if (!process.env[nombre]) {
        console.error('Falta ' + nombre + ' en el archivo .env');
        process.exit(1);
    }
}

// Caddy está adelante, en la misma máquina o en la red privada: se le cree la IP
// real y si el pedido llegó por https. A una dirección pública no se le cree
app.set('trust proxy', 'loopback, uniquelocal');

app.use(express.json());
app.use(express.urlencoded({ extended: false })); // lee el formulario de login

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false, 
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        // En producción la cookie viaja solo por https. En localhost (http) el login sigue andando
        secure: process.env.NODE_ENV === 'production' ? true : 'auto',
        maxAge: 1000 * 60 * 60 * 24 * 7 // 7 dias
    }
}));

// Rutas de login y logout
app.use(require('./src/routes/auth'));

// El panel solo se muestra con sesión. Va antes de express.static, que es quien lo entrega
app.use(protegerPanel);
app.use(express.static('src/public'));
// Las fotos están fuera del repo. Cada foto nueva tiene otro nombre: se pueden guardar mucho tiempo
app.use('/fotos', express.static(require('./src/fotos').CARPETA, {
    index: false,
    immutable: true,
    maxAge: '1y',
    setHeaders: (res) => res.set('X-Content-Type-Options', 'nosniff')
}));

app.get('/', (req, res) => res.send('Backend server is running'));
app.use('/productos', require('./src/routes/productos'));
app.use('/pagos', require('./src/routes/pagos'));
app.use('/stock', require('./src/routes/stock'));
app.use('/pedidos', require('./src/routes/pedidos'));
app.use(require('./src/middleware/errores')); // siempre último

app.listen(PORT, () => console.log('La App está corriendo en el puerto: ' + PORT));