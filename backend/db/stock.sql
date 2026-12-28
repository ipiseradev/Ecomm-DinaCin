CREATE TABLE IF NOT EXISTS variantes (
    id SERIAL PRIMARY KEY,
    producto_id INTEGER NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    nombre VARCHAR(60) NOT NULL DEFAULT 'Unico',
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0 ),
    UNIQUE (producto_id, nombre)
)