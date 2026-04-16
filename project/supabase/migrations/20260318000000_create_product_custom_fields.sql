-- Tabla para campos personalizados (extra) de productos.
-- Cada fila = un par clave-valor por producto; así se persisten sin depender de JSONB.
-- Permite guardar y borrar campos extra sin tocar la estructura de products.

CREATE TABLE IF NOT EXISTS product_custom_fields (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  field_key text NOT NULL,
  field_value text,
  creado_en timestamptz DEFAULT now(),
  UNIQUE(product_id, field_key)
);

CREATE INDEX IF NOT EXISTS idx_product_custom_fields_product_id ON product_custom_fields(product_id);

COMMENT ON TABLE product_custom_fields IS 'Campos adicionales personalizables por producto (nombre del campo + valor).';

-- RLS: mismo criterio que products (autenticados pueden gestionar)
ALTER TABLE product_custom_fields ENABLE ROW LEVEL SECURITY;

-- Política: usuarios autenticados pueden hacer todo (alineado con products)
-- DROP IF EXISTS para que la migración sea idempotente al re-ejecutarla
DROP POLICY IF EXISTS "Authenticated users can manage product_custom_fields" ON product_custom_fields;
CREATE POLICY "Authenticated users can manage product_custom_fields"
  ON product_custom_fields
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);
