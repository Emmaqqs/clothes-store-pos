-- Migración para añadir soporte a múltiples imágenes
ALTER TABLE products ADD COLUMN IF NOT EXISTS imagenes text[] DEFAULT '{}';

-- Migrar la URL antigua (imagen_url) al formato de arreglo, si es que existe
UPDATE products SET imagenes = ARRAY[imagen_url] WHERE imagen_url IS NOT NULL;
