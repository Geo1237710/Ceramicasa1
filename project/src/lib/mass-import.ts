import { supabase } from './supabase';
import { getCategoryById, validateCategoryData } from './departments';
import type { Database } from './supabase';

type ProductInsert = Database['public']['Tables']['products']['Insert'];

export interface ImportResult {
  success: number;
  errors: number;
  total: number;
  errorDetails: Array<{
    row: number;
    product: any;
    error: string;
  }>;
}

/**
 * Procesa la importación masiva de productos
 */
export async function massImportProducts(
  products: any[],
  categoryId: string,
  brandId: string,
  onProgress?: (progress: number, message: string) => void
): Promise<ImportResult> {
  console.log('=== MASS IMPORT PRODUCTS ===');
  console.log('Products count:', products.length);
  console.log('Category:', categoryId);
  console.log('Brand ID:', brandId);

  onProgress?.(0, 'Iniciando importación...');

  // Verificar autenticación
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    throw new Error('Usuario no autenticado');
  }

  const category = getCategoryById(categoryId);
  if (!category) {
    throw new Error('Categoría no encontrada');
  }

  onProgress?.(5, 'Validando datos...');

  const result: ImportResult = {
    success: 0,
    errors: 0,
    total: products.length,
    errorDetails: []
  };

  // Procesar productos en lotes más grandes para mayor velocidad
  const batchSize = 500;
  const totalBatches = Math.ceil(products.length / batchSize);
  
  for (let i = 0; i < products.length; i += batchSize) {
    const currentBatch = Math.floor(i / batchSize) + 1;
    const progressPercent = Math.round((i / products.length) * 90) + 5; // 5-95%
    
    onProgress?.(
      progressPercent, 
      `Procesando lote ${currentBatch}/${totalBatches} (${i + 1}-${Math.min(i + batchSize, products.length)} de ${products.length})`
    );

    const batch = products.slice(i, i + batchSize);
    const processedBatch: ProductInsert[] = [];
    
    // Validar y procesar cada producto del lote
    batch.forEach((product, index) => {
      const globalIndex = i + index;
      
      try {
        // Validar datos según categoría
        const validation = validateCategoryData(categoryId, product);
        if (!validation.isValid) {
          result.errors++;
          result.errorDetails.push({
            row: globalIndex + 2, // +2 porque Excel empieza en 1 y tiene header
            product,
            error: validation.errors.join(', ')
          });
          return;
        }

        // Mapear datos según categoría
        const mappedProduct = mapProductData(product, categoryId, brandId);
        processedBatch.push(mappedProduct);
        
      } catch (error) {
        result.errors++;
        result.errorDetails.push({
          row: globalIndex + 2,
          product,
          error: error instanceof Error ? error.message : 'Error de procesamiento'
        });
      }
    });

    // Insertar lote en Supabase usando upsert
    if (processedBatch.length > 0) {
      try {
        // Usar inserción masiva regular (más confiable que upsert)
        const { data, error } = await supabase
          .from('products')
          .insert(processedBatch)
          .select('id');

        if (error) {
          console.error('Batch insert error:', error);
          
          // Si falla el lote completo, intentar insertar uno por uno
          for (let k = 0; k < processedBatch.length; k++) {
            const singleProduct = processedBatch[k];
            try {
              const { error: singleError } = await supabase
                .from('products')
                .insert(singleProduct);
              
              if (singleError) {
                // Si es error de duplicado, intentar actualizar
                if (singleError.code === '23505') {
                  const { error: updateError } = await supabase
                    .from('products')
                    .update(singleProduct)
                    .eq('clave', singleProduct.clave);
                  
                  if (updateError) {
                    result.errors++;
                    result.errorDetails.push({
                      row: i + k + 2,
                      product: singleProduct,
                      error: `Error actualizando producto duplicado: ${updateError.message}`
                    });
                  } else {
                    result.success++;
                  }
                } else {
                  result.errors++;
                  result.errorDetails.push({
                    row: i + k + 2,
                    product: singleProduct,
                    error: singleError.message
                  });
                }
              } else {
                result.success++;
              }
            } catch (singleErr) {
              result.errors++;
              result.errorDetails.push({
                row: i + k + 2,
                product: singleProduct,
                error: singleErr instanceof Error ? singleErr.message : 'Error desconocido'
              });
            }
          }
        } else {
          result.success += processedBatch.length;
        }
      } catch (batchError) {
        console.error('Batch processing error:', batchError);
        result.errors += processedBatch.length;
        processedBatch.forEach(product => {
          result.errorDetails.push({
            row: -1,
            product,
            error: batchError instanceof Error ? batchError.message : 'Error de lote'
          });
        });
      }
    }

    // Pequeña pausa para no sobrecargar la base de datos
    if (i + batchSize < products.length) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  onProgress?.(100, 'Importación completada');

  console.log('Import result:', result);
  return result;
}

/**
 * Mapea los datos del Excel a la estructura de la base de datos
 */
function mapProductData(product: any, categoryId: string, brandId: string): ProductInsert {
  const baseProduct: ProductInsert = {
    nombre: product.nombre?.toString().trim() || '',
    clave: product.clave?.toString().trim() || null,
    codigo_barras: product.codigo_de_barras?.toString().trim() || null,
    precio: parseFloat(product.precio) || 0,
    marca_id: brandId,
    departamento: getCategoryById(categoryId)?.name || 'General',
    unidad: 'Pieza', // Valor por defecto
    activo: true,
    cantidad_stock: 0,
    stock_minimo: 0
  };

  // Mapeo específico para categorías con medidas y m²
  if (categoryId === 'pisos_azulejos' || categoryId === 'fachaletas') {
    const m2PorCaja = parseFloat(product.m2_por_caja) || null;
    const precioM2 = parseFloat(product.precio_m2) || null;
    const medida = product.medida?.toString().trim() || null;

    return {
      ...baseProduct,
      medida,
      rendimiento_m2: m2PorCaja,
      precio_m2: precioM2,
      especificaciones: {
        m2_por_caja: m2PorCaja,
        categoria: getCategoryById(categoryId)?.name || 'General'
      }
    };
  }

  // Mapeo específico para lavaderos y mallas/cenefas (solo medida)
  if (categoryId === 'lavaderos' || categoryId === 'mallas_cenefas_decorados') {
    const medida = product.medida?.toString().trim() || null;

    return {
      ...baseProduct,
      medida,
      especificaciones: {
        categoria: getCategoryById(categoryId)?.name || 'General'
      }
    };
  }

  // Mezcladoras y regaderas: medida opcional
  if (categoryId === 'mezcladoras_regaderas') {
    const medida = product.medida?.toString().trim() || null;

    return {
      ...baseProduct,
      medida,
      especificaciones: {
        categoria: getCategoryById(categoryId)?.name || 'General'
      }
    };
  }

  // Para otras categorías, agregar especificaciones básicas
  return {
    ...baseProduct,
    especificaciones: {
      categoria: getCategoryById(categoryId)?.name || 'General'
    }
  };
}

/**
 * Obtiene el progreso de una importación (para futuras implementaciones)
 */
export async function getImportProgress(importId: string): Promise<{
  processed: number;
  total: number;
  status: 'processing' | 'completed' | 'failed';
}> {
  // Placeholder para futuras implementaciones con import_logs
  return {
    processed: 0,
    total: 0,
    status: 'completed'
  };
}