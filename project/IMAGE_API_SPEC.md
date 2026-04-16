# Especificación de la API de Imágenes

Este documento describe cómo debe funcionar tu API de imágenes para que el frontend pueda comunicarse correctamente con ella.

## Endpoint de Subida de Imágenes

### URL
```
POST /api/images/upload
```

### Request

**Content-Type:** `multipart/form-data`

**Campos del formulario:**
- `product_id` (string): ID del producto en la base de datos
- `image` (file): Archivo de imagen (JPEG, PNG o WebP)

**Ejemplo usando cURL:**
```bash
curl -X POST http://tu-dominio.com/api/images/upload \
  -F "product_id=123e4567-e89b-12d3-a456-426614174000" \
  -F "image=@/ruta/a/imagen.jpg"
```

### Response

**Éxito (HTTP 200):**
```json
{
  "success": true,
  "url": "https://tu-dominio.com/images/product_123e4567-e89b-12d3-a456-426614174000.jpg"
}
```

**Error (HTTP 400/500):**
```json
{
  "success": false,
  "error": "Descripción del error"
}
```

## Endpoint de Salud (Opcional)

### URL
```
GET /api/images/health
```

### Response
```json
{
  "status": "ok"
}
```

## Configuración CORS

Tu API debe permitir peticiones desde el dominio del frontend. Configura los siguientes headers:

```
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: POST, GET, OPTIONS
Access-Control-Allow-Headers: Content-Type
```

## Configuración del Frontend

En el archivo `.env`, configura la URL de tu API:

```env
VITE_IMAGE_API_URL=/api/images
```

O si tu API está en otro dominio:

```env
VITE_IMAGE_API_URL=https://tu-servidor.com/api/images
```

## Flujo de Trabajo

1. El usuario selecciona una imagen en el formulario de producto
2. El frontend crea el producto en la base de datos primero
3. Luego envía la imagen a tu API con el ID del producto
4. Tu API guarda la imagen y devuelve la URL pública
5. El frontend actualiza el producto con la URL de la imagen

## Debugging

El frontend ahora incluye logs detallados en la consola del navegador. Abre las DevTools (F12) y ve a la pestaña "Console" para ver:

- URL de la API que se está usando
- ID del producto
- Detalles del archivo
- Status de la respuesta HTTP
- Cuerpo de la respuesta

Estos logs te ayudarán a identificar exactamente dónde está fallando la comunicación.
