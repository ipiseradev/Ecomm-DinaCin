-- Agrega la categoría de cada producto. Puede quedar vacía (NULL).
-- Si cambia esta lista, hay que cambiarla también en src/categorias.js,
-- en src/public/panel.html y en src/public/tienda/index.html.
-- Las categorías agregadas después están en sus propios scripts (ver rostro.sql).
BEGIN;

ALTER TABLE productos ADD COLUMN IF NOT EXISTS categoria VARCHAR(20)
    CHECK (categoria IN ('Labios', 'Ojos', 'Piel', 'Pelo', 'Perfumes y cuerpo', 'Accesorios'));

-- Carga inicial, según los productos que había el 28/12/2026. No pisa las que ya tengan una.
UPDATE productos SET categoria = 'Labios' WHERE categoria IS NULL
    AND id IN (5,6,7,11,20,32,37,38,39,41,42,44,46);
UPDATE productos SET categoria = 'Ojos' WHERE categoria IS NULL
    AND id IN (4,14,21,23,30,45,55,75);
UPDATE productos SET categoria = 'Piel' WHERE categoria IS NULL
    AND id IN (15,17,18,28,31,34,35,36,47,48,54,56,63,64,66,67,68,70,71,72,76,77,78);
UPDATE productos SET categoria = 'Pelo' WHERE categoria IS NULL
    AND id IN (12,13,16,58,74);
UPDATE productos SET categoria = 'Perfumes y cuerpo' WHERE categoria IS NULL
    AND id IN (9,22,59,60);
UPDATE productos SET categoria = 'Accesorios' WHERE categoria IS NULL
    AND id IN (3,8,10,19,24,25,26,27,29,33,40,43,49,50,51,52,53,57,61,62,65,69,73,79,80);

COMMIT;
