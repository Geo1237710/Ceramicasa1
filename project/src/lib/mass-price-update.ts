import { supabase } from './supabase';

interface PriceUpdate {
  clave: string;
  nombre?: string;
  precio: number;
  codigo?: string;
  codigo_barras?: string;
  medida?: string;
  rendimiento_m2?: number;
  precio_m2?: number;
  unidad?: string;
}

interface UpdateResult {
  updatedCount: number;
  notFoundCount: number;
  notFound: PriceUpdate[];
  errors: Array<{ clave: string; error: string }>;
}

export async function updateProductPrices(
  brandId: string,
  priceUpdates: PriceUpdate[],
  onProgress?: (current: number, total: number, percentage: number) => void
): Promise<UpdateResult> {
  console.log('=== UPDATING PRODUCT PRICES (OPTIMIZED) ===');
  console.log('Brand ID:', brandId);
  console.log('Updates count:', priceUpdates.length);

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    throw new Error('Usuario no autenticado');
  }

  let updatedCount = 0;
  let notFoundCount = 0;
  const notFound: PriceUpdate[] = [];
  const errors: Array<{ clave: string; error: string }> = [];
  const total = priceUpdates.length;

  if (onProgress) {
    onProgress(0, total, 0);
  }

  console.log('Loading all products for brand...');

  let allProducts: Array<{ id: string; clave: string | null }> = [];
  let from = 0;
  const loadBatchSize = 1000;
  let hasMore = true;

  while (hasMore) {
    const { data, error } = await supabase
      .from('products')
      .select('id, clave')
      .eq('marca_id', brandId)
      .eq('activo', true)
      .range(from, from + loadBatchSize - 1);

    if (error) {
      throw new Error(`Error al cargar productos: ${error.message}`);
    }

    if (!data || data.length === 0) {
      hasMore = false;
    } else {
      allProducts = allProducts.concat(data);
      from += loadBatchSize;
      hasMore = data.length === loadBatchSize;
    }
  }

  console.log(`Loaded ${allProducts.length} products`);

  const productsByClave = new Map<string, { id: string; clave: string | null }>();

  allProducts.forEach(product => {
    if (product.clave) {
      productsByClave.set(product.clave, product);
    }
  });

  const updateBatch: Array<{
    id: string;
    precio: number;
    codigo?: string;
    codigo_barras?: string;
    medida?: string;
    rendimiento_m2?: number | null;
    precio_m2?: number | null;
    unidad?: string;
  }> = [];

  for (let i = 0; i < priceUpdates.length; i++) {
    const update = priceUpdates[i];
    const clave = update.clave?.trim();

    try {
      if (!clave) {
        notFoundCount++;
        errors.push({ clave: 'sin_clave', error: 'Fila sin clave' });
        continue;
      }

      const product = productsByClave.get(clave) ?? null;

      if (!product) {
        console.log(`Product not found for clave: ${clave}`);
        notFoundCount++;
        notFound.push(update);
      } else {
        const updateData: {
          id: string;
          precio: number;
          codigo?: string;
          codigo_barras?: string;
          medida?: string;
          rendimiento_m2?: number | null;
          precio_m2?: number | null;
          unidad?: string;
        } = {
          id: product.id,
          precio: update.precio
        };

        if (update.codigo !== undefined && update.codigo !== null && update.codigo !== '') {
          updateData.codigo = update.codigo;
        }

        if (update.codigo_barras !== undefined && update.codigo_barras !== null && update.codigo_barras !== '') {
          updateData.codigo_barras = update.codigo_barras;
        }

        if (update.medida !== undefined && update.medida !== null && update.medida !== '') {
          updateData.medida = update.medida;
        }

        if (update.rendimiento_m2 !== undefined && update.rendimiento_m2 !== null) {
          updateData.rendimiento_m2 = update.rendimiento_m2;
        }

        if (update.precio_m2 !== undefined && update.precio_m2 !== null) {
          updateData.precio_m2 = update.precio_m2;
        }

        if (update.unidad !== undefined && update.unidad !== null && update.unidad !== '') {
          updateData.unidad = update.unidad;
        }

        updateBatch.push(updateData);
      }

    } catch (err) {
      console.error(`Unexpected error for clave ${clave ?? 'sin_clave'}:`, err);
      errors.push({
        clave: clave ?? 'sin_clave',
        error: err instanceof Error ? err.message : 'Error desconocido'
      });
    }

    if (onProgress && (i + 1) % 100 === 0) {
      const percentage = Math.round(((i + 1) / total) * 50);
      onProgress(i + 1, total, percentage);
    }
  }

  console.log(`Prepared ${updateBatch.length} updates`);

  const batchSize = 100;
  let processedBatches = 0;

  for (let i = 0; i < updateBatch.length; i += batchSize) {
    const batch = updateBatch.slice(i, i + batchSize);

    try {
      const updatePromises = batch.map(item => {
        const updateData: {
          precio: number;
          codigo?: string;
          codigo_barras?: string;
          medida?: string;
          rendimiento_m2?: number | null;
          precio_m2?: number | null;
          unidad?: string;
        } = {
          precio: item.precio
        };

        if (item.codigo !== undefined) {
          updateData.codigo = item.codigo;
        }

        if (item.codigo_barras !== undefined) {
          updateData.codigo_barras = item.codigo_barras;
        }

        if (item.medida !== undefined) {
          updateData.medida = item.medida;
        }

        if (item.rendimiento_m2 !== undefined) {
          updateData.rendimiento_m2 = item.rendimiento_m2;
        }

        if (item.precio_m2 !== undefined) {
          updateData.precio_m2 = item.precio_m2;
        }

        if (item.unidad !== undefined) {
          updateData.unidad = item.unidad;
        }

        return supabase
          .from('products')
          .update(updateData)
          .eq('id', item.id);
      });

      const results = await Promise.all(updatePromises);

      results.forEach((result, index) => {
        if (result.error) {
          console.error(`Error updating product ${batch[index].id}:`, result.error);
          errors.push({ clave: batch[index].id, error: result.error.message });
        } else {
          updatedCount++;
        }
      });

      processedBatches++;

      if (onProgress) {
        const progress = Math.min(50 + Math.round((processedBatches / Math.ceil(updateBatch.length / batchSize)) * 50), 100);
        onProgress(Math.min(total, i + batch.length), total, progress);
      }

    } catch (err) {
      console.error('Batch update error:', err);
      errors.push({
        clave: 'batch',
        error: err instanceof Error ? err.message : 'Error en lote'
      });
    }
  }

  const result = {
    updatedCount,
    notFoundCount,
    notFound,
    errors
  };

  console.log('Update results:', result);
  return result;
}
