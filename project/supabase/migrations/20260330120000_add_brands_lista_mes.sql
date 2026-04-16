-- Mes en que se actualiza la lista del proveedor (1–12), configurable por admin
ALTER TABLE public.brands
  ADD COLUMN IF NOT EXISTS lista_mes smallint NULL
  CONSTRAINT brands_lista_mes_range CHECK (lista_mes IS NULL OR (lista_mes >= 1 AND lista_mes <= 12));

COMMENT ON COLUMN public.brands.lista_mes IS 'Mes (1=Enero … 12=Diciembre) de renovación de lista del proveedor';
