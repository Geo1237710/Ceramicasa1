/*
  # Update product fields to be optional and fix image handling

  1. Changes
    - Make Medida, rendimiento_M2, and precio_M2 optional (nullable)
    - Update constraints to allow null values
    - Set default values for better handling

  2. Image Configuration
    - Ensure proper storage bucket setup
    - Update policies for image access
*/

-- Make the specified fields optional (nullable)
ALTER TABLE products 
  ALTER COLUMN medida DROP NOT NULL;

ALTER TABLE products 
  ALTER COLUMN rendimiento_m2 DROP NOT NULL;

ALTER TABLE products 
  ALTER COLUMN precio_m2 DROP NOT NULL;

-- Update default values for optional fields
ALTER TABLE products 
  ALTER COLUMN medida SET DEFAULT NULL;

ALTER TABLE products 
  ALTER COLUMN rendimiento_m2 SET DEFAULT NULL;

ALTER TABLE products 
  ALTER COLUMN precio_m2 SET DEFAULT NULL;

-- Update check constraints to allow null values
ALTER TABLE products 
  DROP CONSTRAINT IF EXISTS products_rendimiento_m2_check;

ALTER TABLE products 
  ADD CONSTRAINT products_rendimiento_m2_check 
  CHECK (rendimiento_m2 IS NULL OR rendimiento_m2 > 0);

ALTER TABLE products 
  DROP CONSTRAINT IF EXISTS products_precio_m2_check;

ALTER TABLE products 
  ADD CONSTRAINT products_precio_m2_check 
  CHECK (precio_m2 IS NULL OR precio_m2 >= 0);

-- Ensure storage buckets exist with proper configuration
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  ('product-images', 'product-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('brand-logos', 'brand-logos', true, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Remove any restrictive storage policies
DROP POLICY IF EXISTS "Authenticated users can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Public can view product images" ON storage.objects;
DROP POLICY IF EXISTS "Users can update product images" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete product images" ON storage.objects;

-- Create simple, permissive storage policies
CREATE POLICY "Anyone can view images"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id IN ('product-images', 'brand-logos'));

CREATE POLICY "Authenticated users can upload images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id IN ('product-images', 'brand-logos'));

CREATE POLICY "Authenticated users can update images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id IN ('product-images', 'brand-logos'));

CREATE POLICY "Authenticated users can delete images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id IN ('product-images', 'brand-logos'));

-- Update any existing products with null values for the optional fields
UPDATE products 
SET 
  medida = CASE WHEN medida = '' THEN NULL ELSE medida END,
  rendimiento_m2 = CASE WHEN rendimiento_m2 = 0 THEN NULL ELSE rendimiento_m2 END,
  precio_m2 = CASE WHEN precio_m2 = 0 THEN NULL ELSE precio_m2 END
WHERE medida = '' OR rendimiento_m2 = 0 OR precio_m2 = 0;