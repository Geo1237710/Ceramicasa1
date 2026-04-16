-- =====================================================
-- RESET SUPABASE DATABASE - COMPLETE CLEANUP
-- =====================================================

-- Drop all existing tables in correct order (respecting foreign keys)
DROP TABLE IF EXISTS import_logs CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS formats CASCADE;
DROP TABLE IF EXISTS brands CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS companies CASCADE;

-- Drop all custom types
DROP TYPE IF EXISTS user_role CASCADE;
DROP TYPE IF EXISTS import_status CASCADE;

-- Drop all custom functions
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;
DROP FUNCTION IF EXISTS search_products(text, uuid[], decimal, decimal, text, integer, integer) CASCADE;
DROP FUNCTION IF EXISTS get_brand_stats(uuid) CASCADE;
DROP FUNCTION IF EXISTS validate_product_data(text, decimal, uuid, text) CASCADE;
DROP FUNCTION IF EXISTS bulk_insert_products(jsonb, uuid, uuid, uuid) CASCADE;
DROP FUNCTION IF EXISTS handle_new_user() CASCADE;

-- Clear storage buckets
DELETE FROM storage.objects WHERE bucket_id IN ('product-images', 'brand-logos', 'company-logos', 'user-avatars');
DELETE FROM storage.buckets WHERE id IN ('product-images', 'brand-logos', 'company-logos', 'user-avatars');

-- =====================================================
-- CREATE BASIC STRUCTURE WITH MINIMAL RLS
-- =====================================================

-- Create user roles enum
CREATE TYPE user_role AS ENUM ('admin', 'manager', 'viewer');

-- Create companies table
CREATE TABLE companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  description text,
  logo_url text,
  website text,
  phone text,
  email text,
  address text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create users table (NO RLS - Admin has full access)
CREATE TABLE users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  role user_role NOT NULL DEFAULT 'viewer',
  company_id uuid REFERENCES companies(id),
  avatar_url text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create brands table
CREATE TABLE brands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  logo_url text,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create formats table
CREATE TABLE formats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  fields jsonb NOT NULL DEFAULT '[]'::jsonb,
  brand_id uuid NOT NULL REFERENCES brands(id) ON DELETE CASCADE,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create products table (Spanish field names)
CREATE TABLE products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text NOT NULL,
  clave text,
  codigo text,
  codigo_barras text,
  descripcion text,
  precio decimal(10,2) NOT NULL CHECK (precio >= 0),
  medida text NOT NULL,
  rendimiento_M2 decimal(10,2) NOT NULL DEFAULT 1,
  precio_M2 decimal(10,2) NOT NULL DEFAULT 0,
  marca_id uuid NOT NULL REFERENCES brands(id) ON DELETE CASCADE,
  formato_id uuid REFERENCES formats(id) ON DELETE SET NULL,
  departamento text,
  unidad text NOT NULL,
  imagen_url text,
  especificaciones jsonb DEFAULT '{}'::jsonb,
  cantidad_stock integer DEFAULT 0 CHECK (cantidad_stock >= 0),
  stock_minimo integer DEFAULT 0 CHECK (stock_minimo >= 0),
  activo boolean DEFAULT true,
  creado_en timestamptz DEFAULT now(),
  actualizado_en timestamptz DEFAULT now()
);

-- Create import logs table
CREATE TABLE import_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  brand_id uuid NOT NULL REFERENCES brands(id) ON DELETE CASCADE,
  format_id uuid REFERENCES formats(id) ON DELETE SET NULL,
  file_name text NOT NULL,
  file_size bigint,
  total_records integer DEFAULT 0,
  successful_records integer DEFAULT 0,
  failed_records integer DEFAULT 0,
  status text DEFAULT 'pending',
  error_details jsonb,
  processing_time interval,
  created_at timestamptz DEFAULT now(),
  completed_at timestamptz
);

-- =====================================================
-- DISABLE RLS ON ALL TABLES FOR ADMIN ACCESS
-- =====================================================

-- Disable RLS completely - Admin has full access
ALTER TABLE companies DISABLE ROW LEVEL SECURITY;
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE brands DISABLE ROW LEVEL SECURITY;
ALTER TABLE formats DISABLE ROW LEVEL SECURITY;
ALTER TABLE products DISABLE ROW LEVEL SECURITY;
ALTER TABLE import_logs DISABLE ROW LEVEL SECURITY;

-- =====================================================
-- CREATE STORAGE BUCKETS WITH PUBLIC ACCESS
-- =====================================================

-- Create storage buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  ('product-images', 'product-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('brand-logos', 'brand-logos', true, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']),
  ('company-logos', 'company-logos', true, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']),
  ('user-avatars', 'user-avatars', true, 1048576, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Create simple storage policies (public access)
CREATE POLICY "Public read access" ON storage.objects FOR SELECT TO public USING (true);
CREATE POLICY "Authenticated users can upload" ON storage.objects FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update" ON storage.objects FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete" ON storage.objects FOR DELETE TO authenticated USING (true);

-- =====================================================
-- CREATE HELPER FUNCTIONS
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Add triggers for updated_at
CREATE TRIGGER update_companies_updated_at BEFORE UPDATE ON companies FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_brands_updated_at BEFORE UPDATE ON brands FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_formats_updated_at BEFORE UPDATE ON formats FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_products_actualizado_en BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Search products function
CREATE OR REPLACE FUNCTION search_products(
  search_term text DEFAULT '',
  brand_ids uuid[] DEFAULT NULL,
  price_min decimal DEFAULT NULL,
  price_max decimal DEFAULT NULL,
  department_filter text DEFAULT NULL,
  limit_count integer DEFAULT 50,
  offset_count integer DEFAULT 0
) RETURNS TABLE (
  id uuid,
  nombre text,
  descripcion text,
  precio decimal,
  clave text,
  brand_name text,
  departamento text,
  imagen_url text,
  cantidad_stock integer,
  creado_en timestamptz
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id,
    p.nombre,
    p.descripcion,
    p.precio,
    p.clave,
    b.name as brand_name,
    p.departamento,
    p.imagen_url,
    p.cantidad_stock,
    p.creado_en
  FROM products p
  JOIN brands b ON p.marca_id = b.id
  WHERE p.activo = true
    AND b.is_active = true
    AND (search_term = '' OR (
      p.nombre ILIKE '%' || search_term || '%' OR
      p.descripcion ILIKE '%' || search_term || '%' OR
      p.clave ILIKE '%' || search_term || '%' OR
      p.codigo_barras ILIKE '%' || search_term || '%'
    ))
    AND (brand_ids IS NULL OR p.marca_id = ANY(brand_ids))
    AND (price_min IS NULL OR p.precio >= price_min)
    AND (price_max IS NULL OR p.precio <= price_max)
    AND (department_filter IS NULL OR p.departamento = department_filter)
  ORDER BY p.nombre
  LIMIT limit_count
  OFFSET offset_count;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- CREATE DEFAULT COMPANY AND ADMIN USER
-- =====================================================

-- Create default company
INSERT INTO companies (name, description, email, is_active)
VALUES ('Ceramicasa', 'Empresa de cerámicas y materiales de construcción', 'admin@ceramicasa.com', true);

-- Get the company ID for the admin user
DO $$
DECLARE
  company_uuid uuid;
  admin_user_id uuid;
BEGIN
  -- Get company ID
  SELECT id INTO company_uuid FROM companies WHERE name = 'Ceramicasa';
  
  -- Generate admin user ID
  admin_user_id := gen_random_uuid();
  
  -- Insert into auth.users (this creates the authentication record)
  INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    created_at,
    updated_at,
    raw_app_meta_data,
    raw_user_meta_data,
    is_super_admin,
    confirmation_token,
    email_change,
    email_change_token_new,
    recovery_token
  ) VALUES (
    '00000000-0000-0000-0000-000000000000',
    admin_user_id,
    'authenticated',
    'authenticated',
    'admin@ceramicasa.com',
    crypt('Admin1', gen_salt('bf')),
    now(),
    now(),
    now(),
    '{"provider": "email", "providers": ["email"]}',
    '{"full_name": "Administrador"}',
    false,
    '',
    '',
    '',
    ''
  );
  
  -- Insert into users table (this creates the profile)
  INSERT INTO users (
    id,
    email,
    full_name,
    role,
    company_id,
    is_active
  ) VALUES (
    admin_user_id,
    'admin@ceramicasa.com',
    'Administrador',
    'admin',
    company_uuid,
    true
  );
  
  RAISE NOTICE 'Admin user created successfully: admin@ceramicasa.com / Admin1';
END $$;

-- =====================================================
-- CREATE INDEXES FOR PERFORMANCE
-- =====================================================

-- Companies indexes
CREATE INDEX idx_companies_name ON companies(name);
CREATE INDEX idx_companies_is_active ON companies(is_active);

-- Users indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_company_id ON users(company_id);

-- Brands indexes
CREATE INDEX idx_brands_name ON brands(name);
CREATE INDEX idx_brands_company_id ON brands(company_id);
CREATE INDEX idx_brands_is_active ON brands(is_active);

-- Formats indexes
CREATE INDEX idx_formats_name ON formats(name);
CREATE INDEX idx_formats_brand_id ON formats(brand_id);
CREATE INDEX idx_formats_is_active ON formats(is_active);

-- Products indexes
CREATE INDEX idx_products_nombre ON products(nombre);
CREATE INDEX idx_products_clave ON products(clave);
CREATE INDEX idx_products_codigo_barras ON products(codigo_barras);
CREATE INDEX idx_products_marca_id ON products(marca_id);
CREATE INDEX idx_products_formato_id ON products(formato_id);
CREATE INDEX idx_products_departamento ON products(departamento);
CREATE INDEX idx_products_activo ON products(activo);
CREATE INDEX idx_products_precio ON products(precio);
CREATE INDEX idx_products_cantidad_stock ON products(cantidad_stock);
CREATE INDEX idx_products_especificaciones ON products USING GIN(especificaciones);

-- Import logs indexes
CREATE INDEX idx_import_logs_user_id ON import_logs(user_id);
CREATE INDEX idx_import_logs_brand_id ON import_logs(brand_id);
CREATE INDEX idx_import_logs_status ON import_logs(status);
CREATE INDEX idx_import_logs_created_at ON import_logs(created_at);

-- =====================================================
-- SETUP COMPLETE
-- =====================================================

-- Show completion message
DO $$
BEGIN
  RAISE NOTICE '==============================================';
  RAISE NOTICE 'SUPABASE SETUP COMPLETED SUCCESSFULLY!';
  RAISE NOTICE '==============================================';
  RAISE NOTICE 'Admin User Created:';
  RAISE NOTICE '  Email: admin@ceramicasa.com';
  RAISE NOTICE '  Password: Admin1';
  RAISE NOTICE '  Role: admin';
  RAISE NOTICE '';
  RAISE NOTICE 'Default Company: Ceramicasa';
  RAISE NOTICE '';
  RAISE NOTICE 'Tables Created:';
  RAISE NOTICE '  - companies';
  RAISE NOTICE '  - users';
  RAISE NOTICE '  - brands';
  RAISE NOTICE '  - formats';
  RAISE NOTICE '  - products';
  RAISE NOTICE '  - import_logs';
  RAISE NOTICE '';
  RAISE NOTICE 'Storage Buckets:';
  RAISE NOTICE '  - product-images (5MB)';
  RAISE NOTICE '  - brand-logos (2MB)';
  RAISE NOTICE '  - company-logos (2MB)';
  RAISE NOTICE '  - user-avatars (1MB)';
  RAISE NOTICE '';
  RAISE NOTICE 'RLS: DISABLED (Admin has full access)';
  RAISE NOTICE '==============================================';
END $$;