// Deja pasar solo si hay sesión. Lo usan las rutas de la API
function requireAdmin(req, res, next) {
    if (req.session.admin) return next();
    res.status(401).json({ error: "Tenés que ingresar con la contraseña" });
}

// Sin sesión, manda al login a quien quiera abrir panel.html
function protegerPanel(req, res, next) {
    let ruta;
    try {
        ruta = decodeURIComponent(req.path); // para que /panel%2Ehtml no esquive el control
    } catch {
        return next(); // dirección mal escrita: express.static la rechaza
    }

    // Los .css y .js no tienen datos: solo se protege la página
    if (!/panel/i.test(ruta) || /\.(css|js)$/i.test(ruta)) return next();
    if (!req.session.admin) return res.redirect('/login.html');

    res.set('Cache-Control', 'no-store'); // después de salir, "Atrás" no muestra el panel guardado
    next();
}

module.exports = { requireAdmin, protegerPanel };
