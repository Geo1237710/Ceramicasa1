/*
  # Configurar seguridad para búsqueda de productos

  1. Políticas RLS para búsqueda segura
    - Permitir SELECT a usuarios autenticados
    - Restringir campos expuestos
    - Optimizar consultas de búsqueda

  2. Índices para búsqueda rápida
    - Índice compuesto para búsqueda por texto
    - Índices individuales para campos de búsqueda
*/

-- Habilitar RLS en products si no está habilitado
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- Eliminar políticas existentes que puedan causar conflictos
DROP POLICY IF EXISTS "Users can view products from their company brands" ON products;
DROP POLICY IF EXISTS "Managers and admins can manage products" ON products;

-- Política simple para lectura de productos (búsqueda)
CREATE POLICY "Authenticated users can search products"
  ON products
  FOR SELECT
  TO authenticated
  USING (activo = true);

-- Política para gestión de productos (crear, actualizar, eliminar)
CREATE POLICY "Authenticated users can manage products"
  ON products
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Índices optimizados para búsqueda rápida
CREATE INDEX IF NOT EXISTS idx_products_search_codigo_barras 
  ON products USING btree (codigo_barras) 
  WHERE activo = true AND codigo_barras IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_products_search_clave 
  ON products USING btree (clave) 
  WHERE activo = true AND clave IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_products_search_nombre 
  ON products USING btree (nombre) 
  WHERE activo = true;

-- Índice compuesto para búsqueda múltiple
CREATE INDEX IF NOT EXISTS idx_products_search_combined 
  ON products (activo, nombre, clave, codigo_barras) 
  WHERE activo = true;

-- Índice de texto completo para búsqueda avanzada (opcional)
CREATE INDEX IF NOT EXISTS idx_products_fulltext_search 
  ON products USING gin(to_tsvector('spanish', 
    COALESCE(nombre, '') || ' ' || 
    COALESCE(clave, '') || ' ' || 
    COALESCE(codigo_barras, '')
  )) 
  WHERE activo = true;

-- Función optimizada para búsqueda en tiempo real
CREATE OR REPLACE FUNCTION search_products_realtime(
  search_term text,
  result_limit integer DEFAULT 10
)
RETURNS TABLE (
  id uuid,
  codigo_barras text,
  clave text,
  nombre text
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Validar entrada
  IF search_term IS NULL OR trim(search_term) = '' OR length(trim(search_term)) < 2 THEN
    RETURN;
  END IF;

  -- Búsqueda optimizada con límite
  RETURN QUERY
  SELECT 
    p.id,
    p.codigo_barras,
    p.clave,
    p.nombre
  FROM products p
  WHERE p.activo = true
    AND (
      p.codigo_barras ILIKE '%' || search_term || '%' OR
      p.clave ILIKE '%' || search_term || '%' OR
      p.nombre ILIKE '%' || search_term || '%'
    )
  ORDER BY 
    -- Priorizar coincidencias exactas
    CASE 
      WHEN p.codigo_barras = search_term THEN 1
      WHEN p.clave = search_term THEN 2
      WHEN p.nombre = search_term THEN 3
      WHEN p.codigo_barras ILIKE search_term || '%' THEN 4
      WHEN p.clave ILIKE search_term || '%' THEN 5
      WHEN p.nombre ILIKE search_term || '%' THEN 6
      ELSE 7
    END,
    p.nombre
  LIMIT result_limit;
END;
$$;

-- Otorgar permisos para la función
GRANT EXECUTE ON FUNCTION search_products_realtime(text, integer) TO authenticated;