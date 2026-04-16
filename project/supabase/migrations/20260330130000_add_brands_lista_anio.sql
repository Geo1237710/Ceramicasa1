-- Año de referencia de la lista del proveedor (opcional; si es NULL se usa el año actual al mostrar)
ALTER TABLE public.brands
  ADD COLUMN IF NOT EXISTS lista_anio smallint NULL
  CONSTRAINT brands_lista_anio_range CHECK (lista_anio IS NULL OR (lista_anio >= 2000 AND lista_anio <= 2100));

COMMENT ON COLUMN public.brands.lista_anio IS 'Año de la lista del proveedor; si es NULL el indicador usa el año en curso';
