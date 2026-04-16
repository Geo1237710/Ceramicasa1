/*
  # Drop and recreate search_products function with correct columns

  1. Changes
    - Drop existing function
    - Recreate with correct column names from products table
    - imagen_url instead of imagen
    - creado_en instead of created_at
    - actualizado_en instead of updated_at
    - Include all product columns
*/

DROP FUNCTION IF EXISTS search_products(text, integer);

CREATE OR REPLACE FUNCTION search_products(
  search_term text,
  result_limit integer DEFAULT 50
)
RETURNS TABLE (
  id uuid,
  nombre text,
  clave text,
  codigo text,
  codigo_barras text,
  descripcion text,
  precio numeric,
  medida text,
  rendimiento_m2 numeric,
  precio_m2 numeric,
  marca_id uuid,
  formato_id uuid,
  departamento text,
  unidad text,
  imagen_url text,
  especificaciones jsonb,
  cantidad_stock integer,
  stock_minimo integer,
  activo boolean,
  creado_en timestamptz,
  actualizado_en timestamptz,
  brand_name text
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id,
    p.nombre,
    p.clave,
    p.codigo,
    p.codigo_barras,
    p.descripcion,
    p.precio,
    p.medida,
    p.rendimiento_m2,
    p.precio_m2,
    p.marca_id,
    p.formato_id,
    p.departamento,
    p.unidad,
    p.imagen_url,
    p.especificaciones,
    p.cantidad_stock,
    p.stock_minimo,
    p.activo,
    p.creado_en,
    p.actualizado_en,
    b.name as brand_name
  FROM products p
  INNER JOIN brands b ON p.marca_id = b.id
  WHERE p.activo = true 
    AND b.is_active = true
    AND (
      p.nombre ILIKE '%' || search_term || '%'
      OR p.clave ILIKE '%' || search_term || '%'
      OR p.medida ILIKE '%' || search_term || '%'
      OR p.codigo ILIKE '%' || search_term || '%'
      OR p.codigo_barras ILIKE '%' || search_term || '%'
      OR p.descripcion ILIKE '%' || search_term || '%'
      OR b.name ILIKE '%' || search_term || '%'
    )
  ORDER BY 
    CASE 
      WHEN p.clave ILIKE search_term THEN 1
      WHEN p.codigo ILIKE search_term THEN 2
      WHEN p.nombre ILIKE search_term THEN 3
      WHEN p.clave ILIKE search_term || '%' THEN 4
      WHEN p.nombre ILIKE search_term || '%' THEN 5
      ELSE 6
    END,
    p.nombre
  LIMIT result_limit;
END;
$$;