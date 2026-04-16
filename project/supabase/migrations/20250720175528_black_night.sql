/*
  # Configurar seguridad para importación masiva

  1. Políticas RLS para importación masiva
    - Permitir INSERT masivo para usuarios autenticados
    - Permitir UPDATE para edición posterior
    - Configurar UPSERT para evitar duplicados

  2. Índices optimizados
    - Índice único compuesto para upsert
    - Índices para búsqueda rápida

  3. Funciones optimizadas
    - Función para importación por lotes
    - Validación de datos
*/

-- Eliminar políticas existentes que puedan interferir
DROP POLICY IF EXISTS "Managers and admins can manage products" ON products;
DROP POLICY IF EXISTS "Users can view products from their company brands" ON products;

-- Crear políticas optimizadas para importación masiva
CREATE POLICY "Authenticated users can view products"
  ON products
  FOR SELECT
  TO authenticated
  USING (
    marca_id IN (
      SELECT b.id FROM brands b
      JOIN users u ON b.company_id = u.company_id
      WHERE u.id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM users 
      WHERE id = auth.uid() AND role = 'admin'::user_role
    )
  );

CREATE POLICY "Authenticated users can insert products"
  ON products
  FOR INSERT
  TO authenticated
  WITH CHECK (
    marca_id IN (
      SELECT b.id FROM brands b
      JOIN users u ON b.company_id = u.company_id
      WHERE u.id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM users 
      WHERE id = auth.uid() AND role = 'admin'::user_role
    )
  );

CREATE POLICY "Authenticated users can update products"
  ON products
  FOR UPDATE
  TO authenticated
  USING (
    marca_id IN (
      SELECT b.id FROM brands b
      JOIN users u ON b.company_id = u.company_id
      WHERE u.id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM users 
      WHERE id = auth.uid() AND role = 'admin'::user_role
    )
  )
  WITH CHECK (
    marca_id IN (
      SELECT b.id FROM brands b
      JOIN users u ON b.company_id = u.company_id
      WHERE u.id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM users 
      WHERE id = auth.uid() AND role = 'admin'::user_role
    )
  );

-- Crear índice único compuesto para upsert (evitar duplicados por clave y marca)
CREATE UNIQUE INDEX IF NOT EXISTS idx_products_clave_marca_unique 
  ON products(clave, marca_id) 
  WHERE clave IS NOT NULL AND activo = true;

-- Índices adicionales para optimizar importación masiva
CREATE INDEX IF NOT EXISTS idx_products_batch_insert 
  ON products(marca_id, activo, creado_en);

CREATE INDEX IF NOT EXISTS idx_products_search_optimized 
  ON products(marca_id, activo, nombre, clave, codigo_barras);

-- Función optimizada para importación masiva por lotes
CREATE OR REPLACE FUNCTION bulk_upsert_products(
  products_data jsonb,
  p_brand_id uuid
) RETURNS jsonb AS $$
DECLARE
  result jsonb;
  success_count integer := 0;
  error_count integer := 0;
  errors jsonb := '[]'::jsonb;
  product_record jsonb;
  batch_size integer := 100;
  current_batch jsonb[];
  batch_index integer := 0;
BEGIN
  -- Procesar en lotes para mejor rendimiento
  FOR product_record IN SELECT * FROM jsonb_array_elements(products_data)
  LOOP
    current_batch[batch_index] := product_record;
    batch_index := batch_index + 1;
    
    -- Procesar lote cuando alcance el tamaño máximo
    IF batch_index >= batch_size THEN
      BEGIN
        -- Insertar lote usando upsert
        INSERT INTO products (
          nombre,
          clave,
          codigo_barras,
          precio,
          marca_id,
          departamento,
          unidad,
          medida,
          rendimiento_m2,
          precio_m2,
          especificaciones,
          activo,
          cantidad_stock,
          stock_minimo
        )
        SELECT 
          (p->>'nombre')::text,
          NULLIF(trim(p->>'clave'), ''),
          NULLIF(trim(p->>'codigo_barras'), ''),
          COALESCE((p->>'precio')::numeric, 0),
          p_brand_id,
          COALESCE((p->>'departamento')::text, 'General'),
          COALESCE((p->>'unidad')::text, 'Pieza'),
          NULLIF(trim(p->>'medida'), ''),
          (p->>'rendimiento_m2')::numeric,
          (p->>'precio_m2')::numeric,
          COALESCE(p->'especificaciones', '{}'::jsonb),
          COALESCE((p->>'activo')::boolean, true),
          COALESCE((p->>'cantidad_stock')::integer, 0),
          COALESCE((p->>'stock_minimo')::integer, 0)
        FROM unnest(current_batch) AS p
        ON CONFLICT (clave, marca_id) 
        DO UPDATE SET
          nombre = EXCLUDED.nombre,
          codigo_barras = EXCLUDED.codigo_barras,
          precio = EXCLUDED.precio,
          departamento = EXCLUDED.departamento,
          unidad = EXCLUDED.unidad,
          medida = EXCLUDED.medida,
          rendimiento_m2 = EXCLUDED.rendimiento_m2,
          precio_m2 = EXCLUDED.precio_m2,
          especificaciones = EXCLUDED.especificaciones,
          actualizado_en = now();
        
        success_count := success_count + batch_index;
        
      EXCEPTION WHEN OTHERS THEN
        error_count := error_count + batch_index;
        errors := errors || jsonb_build_object(
          'batch', batch_index,
          'error', SQLERRM
        );
      END;
      
      -- Resetear lote
      current_batch := ARRAY[]::jsonb[];
      batch_index := 0;
    END IF;
  END LOOP;
  
  -- Procesar lote restante
  IF batch_index > 0 THEN
    BEGIN
      INSERT INTO products (
        nombre,
        clave,
        codigo_barras,
        precio,
        marca_id,
        departamento,
        unidad,
        medida,
        rendimiento_m2,
        precio_m2,
        especificaciones,
        activo,
        cantidad_stock,
        stock_minimo
      )
      SELECT 
        (p->>'nombre')::text,
        NULLIF(trim(p->>'clave'), ''),
        NULLIF(trim(p->>'codigo_barras'), ''),
        COALESCE((p->>'precio')::numeric, 0),
        p_brand_id,
        COALESCE((p->>'departamento')::text, 'General'),
        COALESCE((p->>'unidad')::text, 'Pieza'),
        NULLIF(trim(p->>'medida'), ''),
        (p->>'rendimiento_m2')::numeric,
        (p->>'precio_m2')::numeric,
        COALESCE(p->'especificaciones', '{}'::jsonb),
        COALESCE((p->>'activo')::boolean, true),
        COALESCE((p->>'cantidad_stock')::integer, 0),
        COALESCE((p->>'stock_minimo')::integer, 0)
      FROM unnest(current_batch) AS p
      ON CONFLICT (clave, marca_id) 
      DO UPDATE SET
        nombre = EXCLUDED.nombre,
        codigo_barras = EXCLUDED.codigo_barras,
        precio = EXCLUDED.precio,
        departamento = EXCLUDED.departamento,
        unidad = EXCLUDED.unidad,
        medida = EXCLUDED.medida,
        rendimiento_m2 = EXCLUDED.rendimiento_m2,
        precio_m2 = EXCLUDED.precio_m2,
        especificaciones = EXCLUDED.especificaciones,
        actualizado_en = now();
      
      success_count := success_count + batch_index;
      
    EXCEPTION WHEN OTHERS THEN
      error_count := error_count + batch_index;
      errors := errors || jsonb_build_object(
        'batch', 'final',
        'error', SQLERRM
      );
    END;
  END IF;
  
  -- Construir resultado
  result := jsonb_build_object(
    'success_count', success_count,
    'error_count', error_count,
    'errors', errors
  );
  
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Función para validar datos antes de importar
CREATE OR REPLACE FUNCTION validate_product_import_data(
  product_data jsonb
) RETURNS jsonb AS $$
DECLARE
  errors text[] := ARRAY[]::text[];
  warnings text[] := ARRAY[]::text[];
BEGIN
  -- Validar campos obligatorios
  IF NOT (product_data ? 'nombre') OR trim(product_data->>'nombre') = '' THEN
    errors := array_append(errors, 'El nombre del producto es obligatorio');
  END IF;
  
  IF NOT (product_data ? 'precio') OR (product_data->>'precio')::numeric <= 0 THEN
    errors := array_append(errors, 'El precio debe ser mayor a 0');
  END IF;
  
  -- Validar formato de datos
  IF product_data ? 'clave' AND length(trim(product_data->>'clave')) > 50 THEN
    warnings := array_append(warnings, 'La clave es muy larga (máximo 50 caracteres)');
  END IF;
  
  IF product_data ? 'codigo_barras' AND length(trim(product_data->>'codigo_barras')) > 50 THEN
    warnings := array_append(warnings, 'El código de barras es muy largo (máximo 50 caracteres)');
  END IF;
  
  RETURN jsonb_build_object(
    'is_valid', array_length(errors, 1) IS NULL,
    'errors', to_jsonb(errors),
    'warnings', to_jsonb(warnings)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;