import { supabase } from './supabase';

export interface ProductCustomFieldRow {
  id: string;
  product_id: string;
  field_key: string;
  field_value: string | null;
  creado_en: string;
}

export interface CustomFieldInput {
  name: string;
  value: string;
}

/**
 * Obtiene todos los campos personalizados de un producto.
 */
export async function getProductCustomFields(productId: string): Promise<ProductCustomFieldRow[]> {
  const { data, error } = await supabase
    .from('product_custom_fields')
    .select('*')
    .eq('product_id', productId)
    .order('field_key');

  if (error) {
    console.error('Error fetching product custom fields:', error);
    throw new Error(`Error al obtener campos personalizados: ${error.message}`);
  }
  return data ?? [];
}

/**
 * Convierte filas de BD a formato { name, value } para el formulario.
 */
export function customFieldsRowsToForm(rows: ProductCustomFieldRow[]): Array<{ id: string; name: string; type: 'text' | 'number' | 'currency'; value: string }> {
  return rows.map((r) => ({
    id: r.id,
    name: r.field_key,
    type: 'text' as const,
    value: r.field_value ?? ''
  }));
}

/**
 * Reemplaza todos los campos personalizados de un producto.
 * Borra los existentes e inserta los nuevos (por nombre + valor).
 */
export async function setProductCustomFields(
  productId: string,
  fields: CustomFieldInput[]
): Promise<void> {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    console.error('setProductCustomFields: no authenticated user', authError);
    throw new Error('Usuario no autenticado');
  }

  const { error: deleteError } = await supabase
    .from('product_custom_fields')
    .delete()
    .eq('product_id', productId);

  if (deleteError) {
    console.error('Error deleting existing custom fields:', deleteError);
    throw new Error(`Error al borrar campos anteriores: ${deleteError.message} (código: ${(deleteError as any).code})`);
  }

  const toInsert = fields
    .filter((f) => f.name.trim().length > 0)
    .map((f) => ({
      product_id: productId,
      field_key: f.name.trim(),
      field_value: f.value?.trim() ?? null
    }));

  if (toInsert.length === 0) {
    console.log('setProductCustomFields: no fields to insert (productId:', productId, ', received:', fields.length, 'fields)');
    return;
  }

  console.log('setProductCustomFields: inserting', toInsert.length, 'fields for product', productId);
  const { error: insertError } = await supabase.from('product_custom_fields').insert(toInsert);

  if (insertError) {
    console.error('Error inserting custom fields:', insertError);
    const code = (insertError as any).code;
    const hint = (insertError as any).hint ?? '';
    throw new Error(`Error al guardar campos personalizados: ${insertError.message}${code ? ` (código: ${code})` : ''}${hint ? ` - ${hint}` : ''}`);
  }
}
