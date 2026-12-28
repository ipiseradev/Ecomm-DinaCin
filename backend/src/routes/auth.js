const router = require('express').Router();
const { createHash, timingSafeEqual } = require('crypto');
const { rateLimit } = require('express-rate-limit');

// 5 intentos fallidos cada 15 minutos. Los que salen bien no cuentan
const limiteDeIntentos = rateLimit({
    windowMs: 1000 * 60 * 15,
    limit: 5,
    skipSuccessfulRequests: true,
    requestWasSuccessful: (req, res) => res.locals.ingreso === true,
    handler: (req, res) => res.redirect('/login.html?error=intentos')
});

// Compara siempre en el mismo tiempo, para no dar pistas de cuánto se acertó
const resumen = (texto) => createHash('sha256').update(texto).digest();
const esCorrecta = (pass) =>
    typeof pass === 'string' && timingSafeEqual(resumen(pass), resumen(process.env.ADMIN_PASSWORD));

router.post('/login', limiteDeIntentos, (req, res, next) => {
    if (!esCorrecta(req.body?.pass)) return res.redirect('/login.html?error=incorrecta');

    // Sesión nueva al ingresar, para que nadie pueda aprovechar una anterior
    req.session.regenerate((error) => {
        if (error) return next(error);
        req.session.admin = true;
        res.locals.ingreso = true;
        res.redirect('/panel.html');
    });
});

router.post('/logout', (req, res, next) => {
    req.session.destroy((error) => {
        if (error) return next(error);
        res.clearCookie('connect.sid');
        res.status(204).send();
    });
});

module.exports = router;
