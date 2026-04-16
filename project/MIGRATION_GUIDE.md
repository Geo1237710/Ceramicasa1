# Guía de Migración - De Supabase Storage a Servidor Linux

Este documento describe el proceso de migración de imágenes desde Supabase Storage al servidor Linux propio.

## Cambios Implementados

### 1. Nueva Arquitectura

**Antes:**
- Imágenes almacenadas en Supabase Storage
- URLs tipo: `https://xxx.supabase.co/storage/v1/object/public/product-images/...`

**Después:**
- Imágenes almacenadas en servidor Linux (192.168.1.82)
- URLs tipo: `http://192.168.1.82/images/products/{id}/archivo.jpg`
- Datos estructurados siguen en Supabase

### 2. Componentes Nuevos

#### Backend (Servidor Linux)
- **API REST Node.js** (`image-server/server.js`)
  - Endpoint `/upload`: Subida de imágenes
  - Endpoint `/delete`: Eliminación de imágenes
  - Endpoint `/health`: Verificación de salud

- **Nginx**
  - Sirve archivos desde `/srv/images` en `/images`
  - Proxy para la API en `/api/images`

#### Frontend
- **`src/lib/image-api.ts`**: Cliente para la API de imágenes
  - `uploadImage()`: Sube imagen al servidor Linux
  - `deleteImage()`: Elimina imagen del servidor
  - `extractPathFromUrl()`: Extrae path de URL
  - `checkImageServerHealth()`: Verifica servidor

- **`src/lib/storage.ts`** (modificado)
  - Ya no usa Supabase Storage
  - Usa `image-api.ts` para todas las operaciones

### 3. Variables de Entorno

Nueva variable añadida:
```env
VITE_IMAGE_API_URL=http://192.168.1.82/api/images
```

## Proceso de Migración

### Fase 1: Configuración Inicial (Completada)

✅ Código frontend actualizado para usar el servidor Linux
✅ API REST creada
✅ Configuración de Nginx preparada
✅ Variables de entorno actualizadas

### Fase 2: Instalación en Servidor Linux (Por hacer)

Seguir las instrucciones en `image-server/README.md`:

1. Preparar directorio `/srv/images`
2. Instalar Node.js y dependencias
3. Configurar y ejecutar la API con PM2
4. Instalar y configurar Nginx
5. Verificar funcionamiento

### Fase 3: Validación (Por hacer)

1. Probar subida de imágenes desde el frontend
2. Verificar que las URLs se almacenan correctamente en Supabase
3. Verificar que las imágenes se muestran en el catálogo
4. Probar actualización de imágenes existentes
5. Probar eliminación de imágenes

### Fase 4: Migración de Imágenes Existentes (Opcional)

Si deseas migrar imágenes antiguas de Supabase Storage al servidor Linux:

#### Opción A: Migración Manual

```bash
# 1. Descargar imágenes de Supabase
# Usar la consola de Supabase o crear un script

# 2. Subir al servidor Linux
scp -r downloaded_images/ user@192.168.1.82:/srv/images/

# 3. Actualizar URLs en la base de datos
# Ejecutar script SQL de actualización
```

#### Opción B: Migración Progresiva

Las imágenes antiguas permanecen en Supabase Storage y funcionan normalmente. Solo las nuevas imágenes van al servidor Linux.

**Ventajas:**
- Sin tiempo de inactividad
- Sin riesgo de pérdida de datos
- Migración gradual

**Desventajas:**
- Dos fuentes de imágenes temporalmente
- Mayor complejidad de gestión

#### Opción C: Script de Migración Automática

Crear un script que:
1. Lee todas las URLs de imágenes desde Supabase
2. Descarga cada imagen
3. La sube al servidor Linux usando la API
4. Actualiza la URL en la base de datos

**Ejemplo de script:**

```javascript
// migration-script.js
const { createClient } = require('@supabase/supabase-js');
const fetch = require('node-fetch');
const FormData = require('form-data');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function migrateImages() {
  // 1. Obtener todos los productos con imágenes
  const { data: products, error } = await supabase
    .from('products')
    .select('id, imagen_url, marca_id')
    .not('imagen_url', 'is', null);

  if (error) throw error;

  console.log(`Found ${products.length} products with images`);

  for (const product of products) {
    try {
      // Solo migrar imágenes de Supabase Storage
      if (!product.imagen_url.includes('supabase.co/storage')) {
        console.log(`Skipping ${product.id} - already migrated`);
        continue;
      }

      console.log(`Migrating ${product.id}...`);

      // 2. Descargar imagen de Supabase
      const imageResponse = await fetch(product.imagen_url);
      const imageBuffer = await imageResponse.buffer();
      const contentType = imageResponse.headers.get('content-type');

      // 3. Subir al servidor Linux
      const formData = new FormData();
      formData.append('image', imageBuffer, {
        filename: `${product.id}.jpg`,
        contentType: contentType
      });
      formData.append('type', 'product');
      formData.append('id', product.id);

      const uploadResponse = await fetch(
        'http://192.168.1.82/api/images/upload',
        {
          method: 'POST',
          body: formData
        }
      );

      const uploadResult = await uploadResponse.json();

      if (!uploadResult.success) {
        throw new Error(uploadResult.error);
      }

      // 4. Actualizar URL en Supabase
      const { error: updateError } = await supabase
        .from('products')
        .update({ imagen_url: uploadResult.url })
        .eq('id', product.id);

      if (updateError) throw updateError;

      console.log(`✓ Migrated ${product.id}`);

    } catch (err) {
      console.error(`✗ Error migrating ${product.id}:`, err.message);
    }
  }

  console.log('Migration complete!');
}

migrateImages().catch(console.error);
```

## Rollback

Si necesitas volver a Supabase Storage:

### 1. Restaurar Código Anterior

```bash
git revert HEAD  # o el commit específico
```

### 2. Eliminar Variable de Entorno

Remover `VITE_IMAGE_API_URL` del `.env`

### 3. Reinstalar Dependencias y Rebuild

```bash
npm install
npm run build
```

## Compatibilidad

### URLs Antiguas (Supabase Storage)

Las URLs antiguas seguirán funcionando:
```
https://xxx.supabase.co/storage/v1/object/public/product-images/...
```

### URLs Nuevas (Servidor Linux)

Las URLs nuevas tienen el formato:
```
http://192.168.1.82/images/products/{id}/archivo.jpg
```

### Detección Automática

El código detecta automáticamente el tipo de URL y funciona con ambas.

## Monitoreo Post-Migración

### Métricas a Monitorear

1. **Espacio en disco**
   ```bash
   df -h /srv/images
   ```

2. **Tráfico de red**
   ```bash
   sudo iftop -i eth0
   ```

3. **Logs de la API**
   ```bash
   pm2 logs image-api
   ```

4. **Logs de Nginx**
   ```bash
   sudo tail -f /var/log/nginx/images_access.log
   ```

### Alertas Recomendadas

- Espacio en disco > 80%
- API no responde
- Nginx devuelve errores 5xx
- Latencia de subida > 5 segundos

## Preguntas Frecuentes

### ¿Puedo usar ambos sistemas simultáneamente?

Sí, el código está diseñado para funcionar con URLs de ambas fuentes.

### ¿Qué pasa con las imágenes antiguas en Supabase?

Siguen siendo accesibles y funcionando. Puedes migrarlas opcionalmente.

### ¿Necesito cambiar algo en la base de datos?

No, el campo `imagen_url` sigue almacenando URLs, solo cambia el origen.

### ¿Qué pasa si el servidor Linux falla?

Las nuevas imágenes no se podrán subir ni visualizar. Recomendamos:
- Configurar backups automáticos
- Tener un plan de recuperación
- Considerar redundancia

### ¿Puedo usar un dominio en lugar de la IP?

Sí, solo actualiza las siguientes configuraciones:
- `VITE_IMAGE_API_URL` en el frontend
- `PUBLIC_URL` en la API
- Configuración de Nginx (server_name)

## Próximos Pasos

1. ✅ Completar instalación en servidor Linux
2. ✅ Verificar funcionamiento
3. ✅ Probar en ambiente de desarrollo
4. ⏳ Decidir estrategia de migración de imágenes antiguas
5. ⏳ Configurar backups automáticos
6. ⏳ Implementar monitoreo
7. ⏳ Documentar procedimientos operativos

## Soporte

Para dudas o problemas, revisar:
- `image-server/README.md` - Instalación y configuración
- Logs de la API: `pm2 logs image-api`
- Logs de Nginx: `/var/log/nginx/images_*.log`
