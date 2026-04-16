/*
  # Fix Storage Permissions for Product Image Updates

  1. Storage Policies
    - Allow authenticated users to update/replace product images
    - Allow deletion of old images when updating
    - Ensure proper permissions for image management

  2. Security
    - Users can only modify images for products in their company's brands
    - Proper authentication checks
    - Safe file operations
*/

-- Drop existing policies to recreate them with proper permissions
DROP POLICY IF EXISTS "Users can update product images" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete product images" ON storage.objects;

-- Allow authenticated users to update product images
CREATE POLICY "Users can update product images"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'product-images' AND
    (
      -- Allow if user owns the brand folder
      (storage.foldername(name))[1] IN (
        SELECT b.id::text
        FROM brands b
        JOIN users u ON b.company_id = u.company_id
        WHERE u.id = auth.uid()
      ) OR
      -- Allow admins to update any image
      EXISTS (
        SELECT 1 FROM users
        WHERE users.id = auth.uid() AND users.role = 'admin'
      )
    )
  )
  WITH CHECK (
    bucket_id = 'product-images' AND
    (
      (storage.foldername(name))[1] IN (
        SELECT b.id::text
        FROM brands b
        JOIN users u ON b.company_id = u.company_id
        WHERE u.id = auth.uid()
      ) OR
      EXISTS (
        SELECT 1 FROM users
        WHERE users.id = auth.uid() AND users.role = 'admin'
      )
    )
  );

-- Allow authenticated users to delete product images (for replacement)
CREATE POLICY "Users can delete product images"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'product-images' AND
    (
      -- Allow if user owns the brand folder
      (storage.foldername(name))[1] IN (
        SELECT b.id::text
        FROM brands b
        JOIN users u ON b.company_id = u.company_id
        WHERE u.id = auth.uid()
      ) OR
      -- Allow admins to delete any image
      EXISTS (
        SELECT 1 FROM users
        WHERE users.id = auth.uid() AND users.role = 'admin'
      )
    )
  );

-- Ensure the bucket allows file replacement (upsert)
UPDATE storage.buckets 
SET public = true, 
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']
WHERE id = 'product-images';