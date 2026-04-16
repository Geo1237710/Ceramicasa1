-- Mejora la búsqueda de productos: normalización de espacios, tokens y sin acentos
-- Así "super   negro", "NEGRO SUPER" o "ceramico" encuentran correctamente.

CREATE EXTENSION IF NOT EXISTS unaccent;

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
SET search_path = public, pg_temp
AS $$
DECLARE
  normalized_input text;
  search_tokens text[];
BEGIN
  -- Normalizar: quitar espacios extra y dividir en tokens
  normalized_input := trim(regexp_replace(coalesce(search_term, ''), '\s+', ' ', 'g'));
  IF normalized_input = '' OR length(normalized_input) < 2 THEN
    RETURN;
  END IF;

  search_tokens := regexp_split_to_array(normalized_input, '\s+');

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
    b.name AS brand_name
  FROM products p
  INNER JOIN brands b ON p.marca_id = b.id
  WHERE p.activo = true
    AND b.is_active = true
    AND (
      SELECT bool_and(
        unaccent(lower(coalesce(p.nombre,'') || ' ' || coalesce(p.clave,'') || ' ' || coalesce(p.codigo,'') || ' ' || coalesce(p.medida,'') || ' ' || coalesce(p.descripcion,'') || ' ' || coalesce(b.name,'')))
        LIKE '%' || unaccent(lower(trim(t))) || '%'
      )
      FROM unnest(search_tokens) AS t
      WHERE trim(t) <> ''
    )
  ORDER BY
    CASE
      WHEN lower(p.clave) = lower(normalized_input) THEN 1
      WHEN lower(p.codigo) = lower(normalized_input) THEN 2
      WHEN lower(p.nombre) = lower(normalized_input) THEN 3
      WHEN unaccent(lower(p.clave)) LIKE unaccent(lower(normalized_input)) || '%' THEN 4
      WHEN unaccent(lower(p.nombre)) LIKE unaccent(lower(normalized_input)) || '%' THEN 5
      ELSE 6
    END,
    p.nombre
  LIMIT result_limit;
END;
$$;
