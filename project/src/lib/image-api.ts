const IMAGE_API_BASE_URL = import.meta.env.VITE_IMAGE_API_URL || '/api/images';

interface UploadResponse {
  success: boolean;
  url?: string;
  error?: string;
}

const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp'
];

const ALLOWED_LOGO_TYPES = [
  'image/jpeg',
  'image/png',
  'image/svg+xml',
  'image/webp'
];

const FILE_SIZE_LIMITS = {
  PRODUCT_IMAGE: 5 * 1024 * 1024,
  BRAND_LOGO: 2 * 1024 * 1024,
  COMPANY_LOGO: 2 * 1024 * 1024,
  USER_AVATAR: 1 * 1024 * 1024
};

export async function uploadImage(
  file: File,
  type: 'products' | 'brands' | 'companies' | 'users',
  id: string | number
): Promise<string> {
  console.log('=== IMAGE API UPLOAD START ===');
  console.log('API Base URL:', IMAGE_API_BASE_URL);
  console.log('Type:', type);
  console.log('ID:', id);
  console.log('File:', file.name, file.type, file.size);

  const isLogoType = type === 'brands' || type === 'companies';
  const allowedTypes = isLogoType ? ALLOWED_LOGO_TYPES : ALLOWED_IMAGE_TYPES;
  const sizeLimit = type === 'products' ? FILE_SIZE_LIMITS.PRODUCT_IMAGE :
                    type === 'brands' ? FILE_SIZE_LIMITS.BRAND_LOGO :
                    type === 'companies' ? FILE_SIZE_LIMITS.COMPANY_LOGO :
                    FILE_SIZE_LIMITS.USER_AVATAR;

  if (!allowedTypes.includes(file.type as any)) {
    const typesList = isLogoType ? 'JPEG, PNG, SVG o WebP' : 'JPEG, PNG o WebP';
    throw new Error(`Tipo de archivo no permitido. Use ${typesList}.`);
  }

  if (file.size > sizeLimit) {
    const maxSizeMB = sizeLimit / (1024 * 1024);
    throw new Error(`El archivo es demasiado grande. Máximo ${maxSizeMB}MB.`);
  }

  const formData = new FormData();
  formData.append('type', type);
  formData.append('id', String(id));
  formData.append('image', file);

  console.log('FormData prepared, sending request...');

  try {
    const response = await fetch(`${IMAGE_API_BASE_URL}/api/images/upload`, {
      method: 'POST',
      body: formData
    });

    console.log('Response status:', response.status);
    console.log('Response headers:', Object.fromEntries(response.headers.entries()));

    const contentType = response.headers.get('content-type');
    console.log('Content-Type:', contentType);

    if (!response.ok) {
      let errorMessage = `HTTP ${response.status}: ${response.statusText}`;

      try {
        const responseText = await response.text();
        console.error('Error response (raw):', responseText);

        try {
          const errorData = JSON.parse(responseText);
          errorMessage = errorData.error || errorMessage;
        } catch (jsonError) {
          errorMessage = responseText || errorMessage;
        }
      } catch (readError) {
        console.error('Could not read error response:', readError);
      }

      throw new Error(errorMessage);
    }

    let data: UploadResponse;

    try {
      const responseText = await response.text();
      console.log('Success response (raw):', responseText);

      if (!responseText) {
        throw new Error('El servidor devolvió una respuesta vacía');
      }

      data = JSON.parse(responseText);
      console.log('Upload response data:', data);
    } catch (parseError) {
      console.error('JSON parse error:', parseError);
      throw new Error('El servidor no devolvió una respuesta JSON válida');
    }

    if (!data.success || !data.url) {
      console.error('Invalid response structure:', data);
      throw new Error(data.error || 'Error al procesar la respuesta del servidor');
    }

    console.log('=== IMAGE API UPLOAD SUCCESS ===');
    console.log('Image URL:', data.url);

    return data.url;

  } catch (error) {
    console.error('=== IMAGE API UPLOAD ERROR ===');
    console.error('Error details:', error);

    if (error instanceof Error) {
      throw error;
    }

    throw new Error('Error al subir imagen al servidor');
  }
}

export async function checkImageServerHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${IMAGE_API_BASE_URL}/api/images/health`);
    const data = await response.json();
    return data.status === 'ok';
  } catch (error) {
    console.error('Image server health check failed:', error);
    return false;
  }
}
