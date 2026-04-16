/*
  # Agregar Usuario Admin Adicional

  1. Cambios
    - Agrega un nuevo usuario administrador con credenciales personalizadas
    - Email: admin@admin.com (Usuario: Admin)
    - Contraseña: Tesla369@
    - Rol: admin
    - Empresa: Ceramicasa

  2. Seguridad
    - El usuario tiene rol de administrador
    - Acceso completo a todas las funciones de la aplicación
    - Usuario adicional al admin@ceramicasa.com existente
*/

-- Agregar nuevo usuario administrador
DO $$
DECLARE
  company_uuid uuid;
  new_admin_user_id uuid;
BEGIN
  -- Obtener el ID de la empresa Ceramicasa
  SELECT id INTO company_uuid FROM companies WHERE name = 'Ceramicasa' LIMIT 1;

  -- Si no existe la empresa, crearla
  IF company_uuid IS NULL THEN
    INSERT INTO companies (name, description, email, is_active)
    VALUES ('Ceramicasa', 'Empresa de cerámicas y materiales de construcción', 'admin@ceramicasa.com', true)
    RETURNING id INTO company_uuid;
  END IF;

  -- Generar ID para el nuevo usuario
  new_admin_user_id := gen_random_uuid();

  -- Verificar si el usuario ya existe
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'admin@admin.com') THEN
    -- Insertar en auth.users (crea el registro de autenticación)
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
      new_admin_user_id,
      'authenticated',
      'authenticated',
      'admin@admin.com',
      crypt('Tesla369@', gen_salt('bf')),
      now(),
      now(),
      now(),
      '{"provider": "email", "providers": ["email"]}',
      '{"full_name": "Admin"}',
      false,
      '',
      '',
      '',
      ''
    );

    -- Insertar en la tabla users (crea el perfil)
    INSERT INTO users (
      id,
      email,
      full_name,
      role,
      company_id,
      is_active
    ) VALUES (
      new_admin_user_id,
      'admin@admin.com',
      'Admin',
      'admin',
      company_uuid,
      true
    );

    RAISE NOTICE 'Nuevo usuario administrador creado: admin@admin.com / Tesla369@';
  ELSE
    RAISE NOTICE 'El usuario admin@admin.com ya existe';
  END IF;
END $$;
