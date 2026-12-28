CREATE TABLE IF NOT EXISTS productos (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    precio INTEGER NOT NULL CHECK (precio >= 0),
    descripcion TEXT
);

INSERT INTO productos (nombre, precio, descripcion) VALUES
('Producto 1', 10000, 'Descripción del producto 1'),
('Producto 2', 20000, 'Descripción del producto 2');