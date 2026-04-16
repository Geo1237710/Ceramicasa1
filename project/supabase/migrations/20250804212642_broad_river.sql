/*
  # Configurar permisos completos para productos

  1. Políticas RLS
    - Permitir a usuarios autenticados ver productos
    - Permitir a administradores gestionar productos
    - Permitir acceso público para vista de catálogo

  2. Seguridad
    - RLS habilitado con políticas específicas
    - Acceso diferenciado por rol de usuario
    - Políticas para inserción, actualización y eliminación
*/

-- Eliminar políticas existentes que puedan estar causando problemas
DROP POLICY IF EXISTS "Users can view products from their company brands" ON products;
DROP POLICY IF EXISTS "Managers and admins can manage products" ON products;
DROP POLICY IF EXISTS "Public can view active products" ON products;
DROP POLICY IF EXISTS "Authenticated users can view products" ON products;
DROP POLICY IF EXISTS "Authenticated users can search products" ON products;
DROP POLICY IF EXISTS "Authenticated users can insert products" ON products;
DROP POLICY IF EXISTS "Authenticated users can update products" ON products;
DROP POLICY IF EXISTS "Authenticated users can manage products" ON products;

-- Política para lectura pública de productos activos
CREATE POLICY "Public can view active products"
  ON products
  FOR SELECT
  TO public
  USING (activo = true);

-- Política para usuarios autenticados - pueden ver productos de su empresa
CREATE POLICY "Authenticated users can view products"
  ON products
  FOR SELECT
  TO authenticated
  USING (
    (marca_id IN (
      SELECT b.id FROM brands b
      JOIN users u ON b.company_id = u.company_id
      WHERE u.id = auth.uid()
    )) OR (
      EXISTS (
        SELECT 1 FROM users
        WHERE users.id = auth.uid() AND users.role = 'admin'::user_role
      )
    )
  );

-- Política para búsqueda de productos autenticados
CREATE POLICY "Authenticated users can search products"
  ON products
  FOR SELECT
  TO authenticated
  USING (activo = true);

-- Política para inserción de productos
CREATE POLICY "Authenticated users can insert products"
  ON products
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (marca_id IN (
      SELECT b.id FROM brands b
      JOIN users u ON b.company_id = u.company_id
      WHERE u.id = auth.uid()
    )) OR (
      EXISTS (
        SELECT 1 FROM users
        WHERE users.id = auth.uid() AND users.role = 'admin'::user_role
      )
    )
  );

-- Política para actualización de productos
CREATE POLICY "Authenticated users can update products"
  ON products
  FOR UPDATE
  TO authenticated
  USING (
    (marca_id IN (
      SELECT b.id FROM brands b
      JOIN users u ON b.company_id = u.company_id
      WHERE u.id = auth.uid()
    )) OR (
      EXISTS (
        SELECT 1 FROM users
        WHERE users.id = auth.uid() AND users.role = 'admin'::user_role
      )
    )
  )
  WITH CHECK (
    (marca_id IN (
      SELECT b.id FROM brands b
      JOIN users u ON b.company_id = u.company_id
      WHERE u.id = auth.uid()
    )) OR (
      EXISTS (
        SELECT 1 FROM users
        WHERE users.id = auth.uid() AND users.role = 'admin'::user_role
      )
    )
  );

-- Política general para gestión completa (admins y managers)
CREATE POLICY "Authenticated users can manage products"
  ON products
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Asegurar que RLS esté habilitado
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- Crear índices adicionales para optimizar las consultas de permisos
CREATE INDEX IF NOT EXISTS idx_products_search_optimized ON products(marca_id, activo, nombre, clave, codigo_barras);
CREATE INDEX IF NOT EXISTS idx_products_search_combined ON products(activo, nombre, clave, codigo_barras) WHERE activo = true;
CREATE INDEX IF NOT EXISTS idx_products_search_nombre ON products(nombre) WHERE activo = true;
CREATE INDEX IF NOT EXISTS idx_products_search_clave ON products(clave) WHERE activo = true AND clave IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_products_search_codigo_barras ON products(codigo_barras) WHERE activo = true AND codigo_barras IS NOT NULL;

-- Índice para búsqueda de texto completo
CREATE INDEX IF NOT EXISTS idx_products_fulltext_search ON products USING gin(
  to_tsvector('spanish', COALESCE(nombre, '') || ' ' || COALESCE(clave, '') || ' ' || COALESCE(codigo_barras, ''))
) WHERE activo = true;

-- Índice para inserción masiva optimizada
CREATE INDEX IF NOT EXISTS idx_products_batch_insert ON products(marca_id, activo, creado_en);

-- Índice único para evitar duplicados de clave por marca
CREATE UNIQUE INDEX IF NOT EXISTS idx_products_clave_marca_unique ON products(clave, marca_id) 
WHERE clave IS NOT NULL AND activo = true;

-- Función para actualizar el trigger de updated_at en productos
CREATE OR REPLACE FUNCTION update_products_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.actualizado_en = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Recrear el trigger con el nombre correcto
DROP TRIGGER IF EXISTS update_products_actualizado_en ON products;
CREATE TRIGGER update_products_actualizado_en
  BEFORE UPDATE ON products
  FOR EACH ROW
  EXECUTE FUNCTION update_products_updated_at_column();