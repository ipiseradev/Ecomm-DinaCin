-- Agrega la foto de cada producto (la dirección, por ejemplo /fotos/abc.webp).
-- No borra ni cambia datos, así que se puede correr más de una vez.
ALTER TABLE productos ADD COLUMN IF NOT EXISTS foto VARCHAR(80);
