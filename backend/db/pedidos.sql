-- Pedidos pagados con Mercado Pago. Solo crea lo que falta: no borra ni cambia datos,
-- así que se puede correr más de una vez. Necesita schema.sql y stock.sql.
BEGIN;

CREATE TABLE IF NOT EXISTS pedidos (
    id SERIAL PRIMARY KEY,
    referencia VARCHAR(64) NOT NULL UNIQUE,      -- el external_reference de Mercado Pago
    mp_order_id VARCHAR(64) UNIQUE,
    nombre VARCHAR(80) NOT NULL,
    telefono VARCHAR(20) NOT NULL,
    email VARCHAR(128) NOT NULL,
    total INTEGER NOT NULL CHECK (total > 0),
    estado VARCHAR(12) NOT NULL DEFAULT 'pendiente'
        CHECK (estado IN ('pendiente', 'pagado', 'rechazado', 'devuelto', 'error')),
    mp_estado VARCHAR(40),
    mp_detalle VARCHAR(60),
    sin_stock BOOLEAN NOT NULL DEFAULT FALSE,    -- se cobró pero no alcanzaba el stock: revisar
    creado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
    pagado_en TIMESTAMPTZ                        -- con fecha, el stock ya se descontó
);

CREATE TABLE IF NOT EXISTS pedido_items (
    id SERIAL PRIMARY KEY,
    pedido_id INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
    producto_id INTEGER REFERENCES productos(id) ON DELETE SET NULL,
    nombre VARCHAR(150) NOT NULL,                -- nombre y precio al momento de comprar
    precio INTEGER NOT NULL CHECK (precio > 0),
    cantidad INTEGER NOT NULL CHECK (cantidad > 0)
);

CREATE INDEX IF NOT EXISTS pedido_items_pedido ON pedido_items (pedido_id);

COMMIT;
