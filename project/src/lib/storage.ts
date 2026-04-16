import { supabase } from './supabase';
import { uploadImage } from './image-api';

// Tipos de archivo permitidos
export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp'
] as const;

export const ALLOWED_LOGO_TYPES = [
  'image/jpeg',
  'image/png',
  'image/svg+xml',
  'image/webp'
] as const;

// Límites de tamaño (en bytes)
export const FILE_SIZE_LIMITS = {
  PRODUCT_IMAGE: 5 * 1024 * 1024, // 5MB
  BRAND_LOGO: 2 * 1024 * 1024,    // 2MB
  COMPANY_LOGO: 2 * 1024 * 1024,  // 2MB
  USER_AVATAR: 1 * 1024 * 1024    // 1MB
} as const;

/**
 * Sube una imagen de producto al servidor Linux
 */
export async function uploadProductImage(
  file: File,
  brandId: string,
  productId?: string
): Promise<{ url: string }> {
  console.log('=== UPLOAD PRODUCT IMAGE ===');
  console.log('File:', file.name, file.type, file.size);
  console.log('Brand ID:', brandId);
  console.log('Product ID:', productId);

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  console.log('Current user:', user?.id, user?.email);

  if (authError || !user) {
    console.error('Auth error:', authError);
    throw new Error('Usuario no autenticado. Por favor, inicie sesión.');
  }

  if (!brandId || brandId === 'undefined') {
    throw new Error('ID de marca no válido');
  }

  if (!ALLOWED_IMAGE_TYPES.includes(file.type as any)) {
    throw new Error('Tipo de archivo no permitido. Use JPEG, PNG o WebP.');
  }

  if (file.size > FILE_SIZE_LIMITS.PRODUCT_IMAGE) {
    throw new Error('El archivo es demasiado grande. Máximo 5MB.');
  }

  const finalProductId = productId || `${brandId}-${Date.now()}`;

  try {
    const result = await uploadImage(file, 'products', finalProductId);

    console.log('=== UPLOAD SUCCESSFUL ===');
    console.log('Image URL:', result);
    console.log('=== END DEBUG ===');

    return { url: result };
  } catch (error) {
    console.error('=== UPLOAD ERROR ===');
    console.error('Error:', error);
    throw error;
  }
}

/**
 * Actualiza la imagen de un producto existente
 */
export async function updateProductImage(
  file: File,
  brandId: string,
  productId: string,
  oldImageUrl?: string
): Promise<{ url: string }> {
  console.log('=== UPDATE PRODUCT IMAGE ===');
  console.log('File:', file.name, file.type, file.size);
  console.log('Brand ID:', brandId);
  console.log('Product ID:', productId);
  console.log('Old image URL:', oldImageUrl);

  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Usuario no autenticado. Por favor, inicie sesión.');
  }

  if (!brandId || brandId === 'undefined') {
    throw new Error('ID de marca no válido');
  }

  if (!productId || productId === 'undefined') {
    throw new Error('ID de producto no válido');
  }

  if (!ALLOWED_IMAGE_TYPES.includes(file.type as any)) {
    throw new Error('Tipo de archivo no permitido. Use JPEG, PNG o WebP.');
  }

  if (file.size > FILE_SIZE_LIMITS.PRODUCT_IMAGE) {
    throw new Error('El archivo es demasiado grande. Máximo 5MB.');
  }

  const result = await uploadProductImage(file, brandId, productId);

  console.log('=== UPDATE SUCCESSFUL ===');
  console.log('New image URL:', result.url);
  console.log('=== END DEBUG ===');

  return result;
}

/**
 * Sube un logo de marca al servidor Linux
 */
export async function uploadBrandLogo(
  file: File,
  brandId: string
): Promise<{ url: string; path: string }> {
  console.log('=== UPLOAD BRAND LOGO TO LINUX SERVER ===');
  console.log('File:', file.name, file.type, file.size);
  console.log('Brand ID:', brandId);

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  console.log('Current user:', user?.id, user?.email);

  if (authError || !user) {
    console.error('Auth error:', authError);
    throw new Error('Usuario no autenticado. Por favor, inicie sesión.');
  }

  if (!ALLOWED_LOGO_TYPES.includes(file.type as any)) {
    throw new Error('Tipo de archivo no permitido. Use JPEG, PNG, SVG o WebP.');
  }

  if (file.size > FILE_SIZE_LIMITS.BRAND_LOGO) {
    throw new Error('El archivo es demasiado grande. Máximo 2MB.');
  }

  try {
    const result = await uploadImage(file, 'brands', brandId);

    console.log('=== UPLOAD SUCCESSFUL ===');
    console.log('Logo URL:', result);
    console.log('=== END DEBUG ===');

    return { url: result, path: result };
  } catch (error) {
    console.error('=== UPLOAD ERROR ===');
    console.error('Error:', error);
    throw error;
  }
}

/**
 * Sube un logo de empresa al servidor Linux
 */
export async function uploadCompanyLogo(
  file: File,
  companyId: string
): Promise<{ url: string; path: string }> {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    throw new Error('Usuario no autenticado. Por favor, inicie sesión.');
  }

  if (!ALLOWED_LOGO_TYPES.includes(file.type as any)) {
    throw new Error('Tipo de archivo no permitido. Use JPEG, PNG, SVG o WebP.');
  }

  if (file.size > FILE_SIZE_LIMITS.COMPANY_LOGO) {
    throw new Error('El archivo es demasiado grande. Máximo 2MB.');
  }

  try {
    const result = await uploadImage(file, 'companies', companyId);
    return { url: result, path: result };
  } catch (error) {
    console.error('Error uploading company logo:', error);
    throw error;
  }
}

/**
 * Sube un avatar de usuario al servidor Linux
 */
export async function uploadUserAvatar(
  file: File,
  userId: string
): Promise<{ url: string; path: string }> {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    throw new Error('Usuario no autenticado. Por favor, inicie sesión.');
  }

  if (!ALLOWED_IMAGE_TYPES.includes(file.type as any)) {
    throw new Error('Tipo de archivo no permitido. Use JPEG, PNG o WebP.');
  }

  if (file.size > FILE_SIZE_LIMITS.USER_AVATAR) {
    throw new Error('El archivo es demasiado grande. Máximo 1MB.');
  }

  try {
    const result = await uploadImage(file, 'users', userId);
    return { url: result, path: result };
  } catch (error) {
    console.error('Error uploading user avatar:', error);
    throw error;
  }
}