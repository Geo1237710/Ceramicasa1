# Servidor de Imágenes - Documentación de Instalación

Este documento describe cómo configurar el servidor Linux (192.168.1.82) para almacenar y servir imágenes del sistema de gestión de productos.

## Arquitectura

El sistema utiliza:
- **Servidor Linux** (192.168.1.82): Almacena las imágenes en `/srv/images`
- **Nginx**: Sirve las imágenes públicamente en `/images`
- **API REST en Node.js**: Maneja la subida y eliminación de imágenes
- **Supabase**: Almacena únicamente las URLs de las imágenes (no archivos binarios)

## Requisitos

- Servidor Linux (Ubuntu/Debian recomendado)
- Node.js v18 o superior
- Nginx
- PM2 (para ejecutar la API en producción)

## Instalación en Servidor Linux

### 1. Preparar el Directorio de Imágenes

```bash
# Crear directorio para imágenes
sudo mkdir -p /srv/images

# Crear subdirectorios
sudo mkdir -p /srv/images/products
sudo mkdir -p /srv/images/brands
sudo mkdir -p /srv/images/companies
sudo mkdir -p /srv/images/users

# Asignar permisos (reemplaza 'www-data' con tu usuario si es necesario)
sudo chown -R www-data:www-data /srv/images
sudo chmod -R 755 /srv/images
```

### 2. Instalar Node.js y NPM

```bash
# Actualizar el sistema
sudo apt update
sudo apt upgrade -y

# Instalar Node.js 18.x
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Verificar instalación
node --version
npm --version
```

### 3. Instalar PM2

```bash
# Instalar PM2 globalmente
sudo npm install -g pm2

# Configurar PM2 para iniciar automáticamente
pm2 startup
# Ejecutar el comando que PM2 te indique
```

### 4. Clonar y Configurar la API de Imágenes

```bash
# Copiar la carpeta image-server al servidor
# Ejemplo usando scp:
# scp -r image-server/ user@192.168.1.82:/home/user/

# En el servidor, ir al directorio
cd /home/user/image-server

# Instalar dependencias
npm install

# Crear archivo .env
cp .env.example .env
nano .env
```

Configurar el archivo `.env`:
```env
PORT=3001
BASE_PATH=/srv/images
PUBLIC_URL=http://192.168.1.82/images
```

### 5. Iniciar la API con PM2

```bash
# Iniciar la aplicación
pm2 start server.js --name image-api

# Guardar la configuración
pm2 save

# Verificar que está corriendo
pm2 status
pm2 logs image-api
```

### 6. Instalar y Configurar Nginx

```bash
# Instalar Nginx
sudo apt install -y nginx

# Copiar configuración
sudo cp nginx-config.conf /etc/nginx/sites-available/image-server

# Crear enlace simbólico
sudo ln -s /etc/nginx/sites-available/image-server /etc/nginx/sites-enabled/

# Eliminar configuración default si existe
sudo rm -f /etc/nginx/sites-enabled/default

# Verificar configuración
sudo nginx -t

# Reiniciar Nginx
sudo systemctl restart nginx

# Habilitar Nginx al inicio
sudo systemctl enable nginx
```

### 7. Configurar Firewall (UFW)

```bash
# Permitir HTTP
sudo ufw allow 80/tcp

# Permitir SSH (si lo necesitas)
sudo ufw allow 22/tcp

# Habilitar firewall
sudo ufw enable

# Verificar estado
sudo ufw status
```

## Configuración del Frontend

### 1. Actualizar Variables de Entorno

En el proyecto frontend, actualizar el archivo `.env`:

```env
# Image Server Configuration
VITE_IMAGE_API_URL=http://192.168.1.100:3001
```

### 2. Reinstalar Dependencias (si es necesario)

```bash
npm install
```

### 3. Ejecutar el Build

```bash
npm run build
```

## Verificación

### 1. Verificar la API

```bash
# Desde cualquier máquina en la red
curl http://192.168.1.100:3001/api/images/health
```

Respuesta esperada:
```json
{
  "status": "ok",
  "timestamp": "2025-01-04T12:00:00.000Z",
  "basePath": "/srv/images",
  "publicUrl": "http://192.168.1.82/images"
}
```

### 2. Verificar Nginx

```bash
# Crear un archivo de prueba
echo "Test image server" | sudo tee /srv/images/test.txt

# Verificar acceso
curl http://192.168.1.82/images/test.txt
```

### 3. Probar Subida de Imagen

Desde el frontend:
1. Iniciar sesión como administrador
2. Crear o editar un producto
3. Subir una imagen
4. Verificar que la URL de la imagen apunta a `http://192.168.1.82/images/...`

## Estructura de Directorios

```
/srv/images/
├── products/
│   ├── {product_id}/
│   │   ├── 1234567890-abcdef12.jpg
│   │   └── ...
├── brands/
│   ├── {brand_id}/
│   │   ├── 1234567890-abcdef12.png
│   │   └── ...
├── companies/
│   └── ...
└── users/
    └── ...
```

## Mantenimiento

### Ver Logs de la API

```bash
pm2 logs image-api
```

### Reiniciar la API

```bash
pm2 restart image-api
```

### Ver Logs de Nginx

```bash
sudo tail -f /var/log/nginx/images_access.log
sudo tail -f /var/log/nginx/images_error.log
```

### Backup de Imágenes

```bash
# Crear backup comprimido
sudo tar -czf /backup/images-$(date +%Y%m%d).tar.gz /srv/images/

# Restaurar backup
sudo tar -xzf /backup/images-20250104.tar.gz -C /
```

## Solución de Problemas

### La API no responde

```bash
# Verificar estado
pm2 status

# Ver logs
pm2 logs image-api

# Reiniciar
pm2 restart image-api
```

### Nginx devuelve 403 Forbidden

```bash
# Verificar permisos
ls -la /srv/images/

# Corregir permisos
sudo chown -R www-data:www-data /srv/images
sudo chmod -R 755 /srv/images
```

### Las imágenes no se cargan en el frontend

1. Verificar que la URL en `.env` es correcta
2. Verificar que el servidor es accesible desde la red
3. Verificar logs de Nginx: `sudo tail -f /var/log/nginx/images_error.log`
4. Verificar que no hay firewall bloqueando el puerto 80

### Error de CORS

Verificar que la API está respondiendo con los headers CORS correctos:
```bash
curl -H "Origin: http://localhost:5173" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: Content-Type" \
  -X OPTIONS \
  http://192.168.1.100:3001/api/images/upload -v
```

## Seguridad

### Recomendaciones

1. **No exponer el servidor a Internet** sin HTTPS configurado
2. **Limitar acceso por IP** si es posible (agregar en nginx)
3. **Configurar HTTPS** con Let's Encrypt si el servidor está expuesto
4. **Backup regular** de las imágenes
5. **Monitorear espacio en disco**

### Configurar HTTPS (Opcional)

Si necesitas HTTPS:

```bash
# Instalar Certbot
sudo apt install -y certbot python3-certbot-nginx

# Obtener certificado (requiere dominio)
sudo certbot --nginx -d tu-dominio.com

# Renovación automática
sudo certbot renew --dry-run
```

## Notas Importantes

1. **Supabase Storage ya no se usa**: Todas las imágenes nuevas se almacenan en el servidor Linux
2. **Migración de imágenes existentes**: Las imágenes antiguas en Supabase Storage seguirán funcionando, pero nuevas subidas irán al servidor Linux
3. **Base de datos**: Supabase sigue siendo usado para datos estructurados (productos, marcas, etc.)
4. **URLs en la base de datos**: Se almacenan como `http://192.168.1.82/images/products/{id}/archivo.jpg`

## Contacto y Soporte

Para problemas o dudas, consultar los logs o crear un issue en el repositorio del proyecto.
