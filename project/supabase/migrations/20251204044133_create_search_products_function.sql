/*
  # Create search_products function

  1. New Functions
    - `search_products(search_term text, result_limit integer)`
      - Searches products by name, clave, medida, codigo, codigo_barras, descripcion, and brand name
      - Returns products with brand information
      - Case-insensitive search
      - Limited to active products and brands only
  
  2. Purpose
    - Enable fast and accurate product search across multiple fields including brand names
    - Solve the limitation of Supabase JS client not being able to search foreign key fields with .or()
*/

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
  medida text,
  unidad text,
  precio numeric,
  stock_minimo integer,
  descripcion text,
  departamento text,
  activo boolean,
  imagen text,
  marca_id uuid,
  created_at timestamptz,
  updated_at timestamptz,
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
    p.medida,
    p.unidad,
    p.precio,
    p.stock_minimo,
    p.descripcion,
    p.departamento,
    p.activo,
    p.imagen,
    p.marca_id,
    p.created_at,
    p.updated_at,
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