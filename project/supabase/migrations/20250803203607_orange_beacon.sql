/*
  # Habilitar acceso público a productos

  1. Políticas RLS
    - Permitir lectura pública de productos activos
    - Permitir lectura pública de marcas activas
    - Permitir lectura pública de empresas activas

  2. Seguridad
    - Solo productos, marcas y empresas activas son visibles públicamente
    - No se permite escritura sin autenticación
    - Los datos sensibles siguen protegidos
*/

-- Políticas públicas para productos
DROP POLICY IF EXISTS "Public can view active products" ON products;
CREATE POLICY "Public can view active products"
  ON products
  FOR SELECT
  TO public
  USING (activo = true);

-- Políticas públicas para marcas
DROP POLICY IF EXISTS "Public can view active brands" ON brands;
CREATE POLICY "Public can view active brands"
  ON brands
  FOR SELECT
  TO public
  USING (is_active = true);

-- Políticas públicas para empresas
DROP POLICY IF EXISTS "Public can view active companies" ON companies;
CREATE POLICY "Public can view active companies"
  ON companies
  FOR SELECT
  TO public
  USING (is_active = true);

-- Políticas públicas para formatos (para mostrar información completa de productos)
DROP POLICY IF EXISTS "Public can view active formats" ON formats;
CREATE POLICY "Public can view active formats"
  ON formats
  FOR SELECT
  TO public
  USING (is_active = true);