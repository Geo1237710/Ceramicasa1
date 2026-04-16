# Guía Rápida de Despliegue - Servidor de Imágenes

## Requisitos Previos

- Servidor Linux con IP 192.168.1.82
- Acceso SSH al servidor
- Usuario con permisos sudo

## Instalación Rápida (15 minutos)

### 1. Preparar el Servidor

```bash
# Conectar al servidor
ssh usuario@192.168.1.82

# Actualizar sistema
sudo apt update && sudo apt upgrade -y

# Instalar Node.js 18.x
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Instalar PM2
sudo npm install -g pm2

# Instalar Nginx
sudo apt install -y nginx

# Crear directorio de imágenes
sudo mkdir -p /srv/images/{products,brands,companies,users}
sudo chown -R www-data:www-data /srv/images
sudo chmod -R 755 /srv/images
```

### 2. Desplegar la API

```bash
# Copiar la carpeta image-server al servidor
# Desde tu máquina local:
scp -r image-server/ usuario@192.168.1.82:/home/usuario/

# En el servidor:
cd /home/usuario/image-server

# Instalar dependencias
npm install

# Crear archivo .env
cat > .env << EOF
PORT=3001
BASE_PATH=/srv/images
PUBLIC_URL=http://192.168.1.82/images
EOF

# Iniciar con PM2
pm2 start server.js --name image-api
pm2 save
pm2 startup
# Ejecutar el comando que PM2 sugiere
```

### 3. Configurar Nginx

```bash
# Copiar configuración
sudo cp nginx-config.conf /etc/nginx/sites-available/image-server

# Activar configuración
sudo ln -s /etc/nginx/sites-available/image-server /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default

# Verificar configuración
sudo nginx -t

# Si todo está bien, reiniciar Nginx
sudo systemctl restart nginx
sudo systemctl enable nginx
```

### 4. Configurar Firewall

```bash
# Permitir HTTP
sudo ufw allow 80/tcp

# Permitir SSH (si lo necesitas)
sudo ufw allow 22/tcp

# Habilitar firewall
sudo ufw --force enable
```

### 5. Verificar Instalación

```bash
# Verificar API
curl http://192.168.1.82/api/images/health

# Deberías ver algo como:
# {
#   "status": "ok",
#   "timestamp": "2025-01-04T12:00:00.000Z",
#   "basePath": "/srv/images",
#   "publicUrl": "http://192.168.1.82/images"
# }

# Verificar Nginx
echo "Test" | sudo tee /srv/images/test.txt
curl http://192.168.1.82/images/test.txt
# Deberías ver: Test

# Ver logs
pm2 logs image-api
```

## Configurar el Frontend

El frontend ya está configurado y listo para usar. Las variables de entorno ya están en su lugar.

```bash
# En tu proyecto local
npm run dev

# Para producción
npm run build
```

## Prueba End-to-End

1. Abrir el frontend en el navegador
2. Iniciar sesión como administrador
3. Crear o editar un producto
4. Subir una imagen
5. Verificar que aparece en el catálogo
6. Verificar en el servidor:
   ```bash
   ls -la /srv/images/products/
   ```

## Solución Rápida de Problemas

### La API no responde

```bash
pm2 restart image-api
pm2 logs image-api
```

### Nginx devuelve 403

```bash
sudo chown -R www-data:www-data /srv/images
sudo chmod -R 755 /srv/images
```

### No se pueden subir imágenes

```bash
# Verificar que la API está corriendo
pm2 status

# Verificar logs
pm2 logs image-api

# Verificar firewall
sudo ufw status
```

### Error de CORS

```bash
# Verificar que la API está respondiendo correctamente
curl -H "Origin: http://localhost:5173" \
  -H "Access-Control-Request-Method: POST" \
  -X OPTIONS \
  http://192.168.1.82/api/images/upload -v

# Deberías ver headers CORS en la respuesta
```

## Comandos de Mantenimiento

```bash
# Ver estado
pm2 status

# Ver logs
pm2 logs image-api

# Reiniciar
pm2 restart image-api

# Ver espacio en disco
df -h /srv/images

# Backup de imágenes
sudo tar -czf /backup/images-$(date +%Y%m%d).tar.gz /srv/images/
```

## Script de Instalación Completo

Si prefieres un script automatizado, guarda esto como `install.sh`:

```bash
#!/bin/bash

set -e

echo "=== Instalando Servidor de Imágenes ==="

# Actualizar sistema
echo "Actualizando sistema..."
sudo apt update && sudo apt upgrade -y

# Instalar Node.js
echo "Instalando Node.js..."
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Instalar PM2
echo "Instalando PM2..."
sudo npm install -g pm2

# Instalar Nginx
echo "Instalando Nginx..."
sudo apt install -y nginx

# Crear directorios
echo "Creando directorios..."
sudo mkdir -p /srv/images/{products,brands,companies,users}
sudo chown -R www-data:www-data /srv/images
sudo chmod -R 755 /srv/images

# Instalar dependencias de la API
echo "Instalando dependencias de la API..."
cd ~/image-server
npm install

# Crear .env
echo "Creando archivo .env..."
cat > .env << EOF
PORT=3001
BASE_PATH=/srv/images
PUBLIC_URL=http://192.168.1.82/images
EOF

# Iniciar API
echo "Iniciando API..."
pm2 start server.js --name image-api
pm2 save

# Configurar Nginx
echo "Configurando Nginx..."
sudo cp nginx-config.conf /etc/nginx/sites-available/image-server
sudo ln -s /etc/nginx/sites-available/image-server /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl restart nginx
sudo systemctl enable nginx

# Configurar firewall
echo "Configurando firewall..."
sudo ufw allow 80/tcp
sudo ufw allow 22/tcp
sudo ufw --force enable

# Verificar
echo ""
echo "=== Verificando Instalación ==="
curl http://192.168.1.82/api/images/health

echo ""
echo "=== Instalación Completa ==="
echo "API corriendo en: http://192.168.1.82/api/images"
echo "Imágenes servidas desde: http://192.168.1.82/images"
echo ""
echo "Comandos útiles:"
echo "  pm2 status"
echo "  pm2 logs image-api"
echo "  pm2 restart image-api"
```

Ejecutar:
```bash
chmod +x install.sh
./install.sh
```

## Siguiente Paso

Una vez completada la instalación, el sistema está listo para usar. Todas las nuevas imágenes se almacenarán en el servidor Linux.

Para más detalles, consulta:
- `image-server/README.md` - Documentación completa
- `MIGRATION_GUIDE.md` - Guía de migración
- `REFACTORING_SUMMARY.md` - Resumen de cambios
