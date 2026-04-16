import { supabase } from './supabase';
import { uploadProductImage, updateProductImage } from './storage';

export interface ImageUpdateResult {
  fileName: string;
  productKey: string;
  status: 'success' | 'error' | 'not_found';
  message: string;
  productName?: string;
}

export async function processImageFile(
  file: File,
  brandId: string
): Promise<ImageUpdateResult> {
  const fileName = file.name;
  const productKey = fileName.substring(0, fileName.lastIndexOf('.')) || fileName;

  console.log(`Processing image: ${fileName} for product key: ${productKey}`);

  try {
    const { data: product, error: searchError } = await supabase
      .from('products')
      .select('id, nombre, marca_id, imagen_url')
      .eq('clave', productKey)
      .eq('marca_id', brandId)
      .eq('activo', true)
      .maybeSingle();

    if (searchError) {
      console.error(`Error searching product ${productKey}:`, searchError);
      return {
        fileName,
        productKey,
        status: 'error',
        message: `Error en búsqueda: ${searchError.message}`
      };
    }

    if (!product) {
      return {
        fileName,
        productKey,
        status: 'not_found',
        message: 'Producto no encontrado'
      };
    }

    const imageResult = product.imagen_url
      ? await updateProductImage(file, brandId, product.id, product.imagen_url)
      : await uploadProductImage(file, brandId, product.id);

    const { error: updateError } = await supabase
      .from('products')
      .update({ imagen_url: imageResult.url })
      .eq('id', product.id);

    if (updateError) {
      console.error(`Error updating product ${productKey}:`, updateError);
      return {
        fileName,
        productKey,
        status: 'error',
        message: `Error al actualizar: ${updateError.message}`,
        productName: product.nombre
      };
    }

    return {
      fileName,
      productKey,
      status: 'success',
      message: 'Imagen actualizada correctamente',
      productName: product.nombre
    };

  } catch (error) {
    console.error(`Unexpected error processing ${fileName}:`, error);
    return {
      fileName,
      productKey,
      status: 'error',
      message: error instanceof Error ? error.message : 'Error desconocido'
    };
  }
}

export async function processBulkImages(
  files: File[],
  brandId: string,
  onProgress?: (current: number, total: number) => void
): Promise<{
  results: ImageUpdateResult[];
  summary: {
    total: number;
    success: number;
    notFound: number;
    errors: number;
  };
}> {
  const results: ImageUpdateResult[] = [];
  let successCount = 0;
  let notFoundCount = 0;
  let errorCount = 0;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];

    if (onProgress) {
      onProgress(i + 1, files.length);
    }

    const result = await processImageFile(file, brandId);
    results.push(result);

    switch (result.status) {
      case 'success':
        successCount++;
        break;
      case 'not_found':
        notFoundCount++;
        break;
      case 'error':
        errorCount++;
        break;
    }
  }

  return {
    results,
    summary: {
      total: files.length,
      success: successCount,
      notFound: notFoundCount,
      errors: errorCount
    }
  };
}
