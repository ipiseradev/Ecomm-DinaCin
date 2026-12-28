// Recibe los errores de todas las rutas. El detalle queda en la consola del servidor
// y a la persona le llega un mensaje simple
module.exports = (error, req, res, next) => {
    if (res.headersSent) return next(error);

    // Entre 400 y 499, el pedido vino mal armado. El resto son fallas nuestras
    const status = error.status >= 400 && error.status < 500 ? error.status : 500;
    if (status === 500) console.error(error);

    res.status(status).json({
        error: status === 500 ? "Algo salió mal. Probá de nuevo en un rato" : "El pedido no es válido"
    });
};
