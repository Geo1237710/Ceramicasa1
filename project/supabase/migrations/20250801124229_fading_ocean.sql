/*
  # Fix trigger column name for products table

  1. Problem
    - The trigger is trying to update "updated_at" column
    - But the column was renamed to "actualizado_en" in Spanish
    - This causes "record 'new' has no field 'updated_at'" error

  2. Solution
    - Update the trigger to use the correct column name "actualizado_en"
    - Ensure the trigger function works with Spanish column names
*/

-- Drop the existing trigger
DROP TRIGGER IF EXISTS update_products_actualizado_en ON products;

-- Create updated trigger function that uses correct column name
CREATE OR REPLACE FUNCTION update_products_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.actualizado_en = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create the trigger with correct function
CREATE TRIGGER update_products_actualizado_en
  BEFORE UPDATE ON products
  FOR EACH ROW
  EXECUTE FUNCTION update_products_updated_at_column();