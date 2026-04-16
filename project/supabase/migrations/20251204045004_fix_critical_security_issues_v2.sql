/*
  # Fix Critical Security Issues

  ## 1. Enable RLS on All Tables
    - Enable RLS on companies, users, brands, formats, and import_logs tables
    - These tables had policies but RLS was not enabled
  
  ## 2. Fix Duplicate Policies on Products Table
    - Remove redundant policies that overlap with "Authenticated users can manage products"
    - Keep only necessary distinct policies
  
  ## 3. Optimize RLS Policies with (select auth.uid())
    - Update policies to use (select auth.uid()) instead of auth.uid()
    - This prevents re-evaluation for each row, improving performance
  
  ## 4. Add Missing Index on Foreign Key
    - Add index on import_logs.format_id to improve query performance
  
  ## 5. Drop Unused Indexes
    - Remove indexes that are not being used to improve write performance
  
  ## 6. Fix Function Search Paths
    - Set search_path on functions to prevent role mutable search path issues
*/

-- ================================================
-- 1. ENABLE RLS ON ALL TABLES
-- ================================================

ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE formats ENABLE ROW LEVEL SECURITY;
ALTER TABLE import_logs ENABLE ROW LEVEL SECURITY;

-- ================================================
-- 2. FIX DUPLICATE POLICIES ON PRODUCTS TABLE
-- ================================================

-- Drop redundant policies that overlap with the ALL policy
DROP POLICY IF EXISTS "Authenticated users can insert products" ON products;
DROP POLICY IF EXISTS "Authenticated users can update products" ON products;
DROP POLICY IF EXISTS "Authenticated users can view products" ON products;
DROP POLICY IF EXISTS "Authenticated users can search products" ON products;

-- Keep only:
-- - "Authenticated users can manage products" (ALL)
-- - "Public can view active products" (SELECT for public)

-- ================================================
-- 3. OPTIMIZE RLS POLICIES WITH (select auth.uid())
-- ================================================

-- Recreate the main management policy with optimized auth function
DROP POLICY IF EXISTS "Authenticated users can manage products" ON products;

CREATE POLICY "Authenticated users can manage products"
  ON products
  FOR ALL
  TO authenticated
  USING (
    marca_id IN (
      SELECT b.id
      FROM brands b
      JOIN users u ON b.company_id = u.company_id
      WHERE u.id = (select auth.uid())
    )
    OR EXISTS (
      SELECT 1
      FROM users
      WHERE users.id = (select auth.uid())
      AND users.role = 'admin'::user_role
    )
  )
  WITH CHECK (
    marca_id IN (
      SELECT b.id
      FROM brands b
      JOIN users u ON b.company_id = u.company_id
      WHERE u.id = (select auth.uid())
    )
    OR EXISTS (
      SELECT 1
      FROM users
      WHERE users.id = (select auth.uid())
      AND users.role = 'admin'::user_role
    )
  );

-- ================================================
-- 4. ADD MISSING INDEX ON FOREIGN KEY
-- ================================================

CREATE INDEX IF NOT EXISTS idx_import_logs_format_id ON import_logs(format_id);

-- ================================================
-- 5. DROP UNUSED INDEXES
-- ================================================

-- Drop unused product search indexes
DROP INDEX IF EXISTS idx_products_search_clave;
DROP INDEX IF EXISTS idx_products_search_combined;
DROP INDEX IF EXISTS idx_products_fulltext_search;
DROP INDEX IF EXISTS idx_products_search_optimized;
DROP INDEX IF EXISTS idx_products_formato_id;
DROP INDEX IF EXISTS idx_products_departamento;
DROP INDEX IF EXISTS idx_products_precio;
DROP INDEX IF EXISTS idx_products_especificaciones;

-- Drop unused company indexes
DROP INDEX IF EXISTS idx_companies_name;
DROP INDEX IF EXISTS idx_companies_is_active;

-- Drop unused user indexes
DROP INDEX IF EXISTS idx_users_email;
DROP INDEX IF EXISTS idx_users_role;
DROP INDEX IF EXISTS idx_users_company_id;

-- Drop unused brand indexes
DROP INDEX IF EXISTS idx_brands_name;
DROP INDEX IF EXISTS idx_brands_company_id;
DROP INDEX IF EXISTS idx_brands_is_active;

-- Drop unused format indexes
DROP INDEX IF EXISTS idx_formats_name;
DROP INDEX IF EXISTS idx_formats_is_active;

-- Drop unused import_logs indexes
DROP INDEX IF EXISTS idx_import_logs_user_id;
DROP INDEX IF EXISTS idx_import_logs_status;
DROP INDEX IF EXISTS idx_import_logs_created_at;

-- ================================================
-- 6. FIX FUNCTION SEARCH PATHS
-- ================================================

-- Fix search_products function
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

-- Fix other functions with correct signatures
ALTER FUNCTION update_products_updated_at_column() SET search_path = public, pg_temp;
ALTER FUNCTION update_updated_at_column() SET search_path = public, pg_temp;
ALTER FUNCTION search_products_realtime(text, integer) SET search_path = public, pg_temp;
ALTER FUNCTION bulk_upsert_products(jsonb, uuid) SET search_path = public, pg_temp;
ALTER FUNCTION validate_product_import_data(jsonb) SET search_path = public, pg_temp;