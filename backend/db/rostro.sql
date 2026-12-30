-- Agrega la categoría "Rostro". Se corre después de categorias.sql.
-- No toca ningún producto y se puede repetir: solo cambia la lista que acepta la base.
BEGIN;

ALTER TABLE productos DROP CONSTRAINT IF EXISTS productos_categoria_check;
ALTER TABLE productos ADD CONSTRAINT productos_categoria_check
    CHECK (categoria IN ('Labios', 'Ojos', 'Rostro', 'Piel', 'Pelo', 'Perfumes y cuerpo', 'Accesorios'));

COMMIT;
