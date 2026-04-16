-- ID de categoría (mismo valor que CATEGORIES.id en la app: baños, recubrimientos, etc.)
ALTER TABLE public.brands
  ADD COLUMN IF NOT EXISTS department text NULL;

COMMENT ON COLUMN public.brands.department IS 'ID de departamento/categoría (CATEGORIES.id)';
