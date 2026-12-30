-- Colores de producto. Solo agrega columnas: no borra ni cambia datos, así que se puede
-- correr más de una vez. Necesita schema.sql, stock.sql y pedidos.sql.
-- Cada color es una fila de "variantes" con su stock.
BEGIN;

-- El color del circulito en la tienda. Vacío: se deduce del nombre ("Rosa", "Negro"...)
ALTER TABLE variantes ADD COLUMN IF NOT EXISTS color VARCHAR(7) CHECK (color ~ '^#[0-9a-f]{6}$');

-- Qué color se compró. El nombre queda aunque después se quite el color
ALTER TABLE pedido_items ADD COLUMN IF NOT EXISTS variante_id INTEGER REFERENCES variantes(id) ON DELETE SET NULL;
ALTER TABLE pedido_items ADD COLUMN IF NOT EXISTS variante VARCHAR(60);

COMMIT;
