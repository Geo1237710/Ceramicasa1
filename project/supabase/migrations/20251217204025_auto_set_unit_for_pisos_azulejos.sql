/*
  # Auto-set unit for Pisos y azulejos department

  1. Changes
    - Creates a trigger function that automatically sets unit to 'Caja' when department is 'Pisos y azulejos'
    - Applies to both INSERT and UPDATE operations
    - Ensures data consistency for all floor and tile products

  2. Security
    - No changes to RLS policies
*/

-- Create function to auto-set unit for Pisos y azulejos
CREATE OR REPLACE FUNCTION auto_set_unit_for_pisos_azulejos()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.departamento = 'Pisos y azulejos' THEN
    NEW.unidad := 'Caja';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop trigger if exists
DROP TRIGGER IF EXISTS trigger_auto_set_unit_pisos_azulejos ON products;

-- Create trigger
CREATE TRIGGER trigger_auto_set_unit_pisos_azulejos
  BEFORE INSERT OR UPDATE ON products
  FOR EACH ROW
  EXECUTE FUNCTION auto_set_unit_for_pisos_azulejos();