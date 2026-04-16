#!/usr/bin/env node

const http = require('http');

const API_URL = 'http://192.168.1.82/api/images/health';

console.log('🔍 Verificando conexión al servidor de imágenes...\n');
console.log(`URL: ${API_URL}\n`);

const request = http.get(API_URL, (res) => {
    let data = '';

    res.on('data', (chunk) => {
        data += chunk;
    });

    res.on('end', () => {
        console.log(`✅ Respuesta recibida (Status: ${res.statusCode})\n`);

        try {
            const json = JSON.parse(data);
            console.log('📊 Datos del servidor:');
            console.log(JSON.stringify(json, null, 2));
            console.log('\n✅ Servidor funcionando correctamente!');
        } catch (error) {
            console.log('❌ Error al parsear respuesta:', data);
        }
    });
});

request.on('error', (error) => {
    console.log('❌ Error de conexión:\n');
    console.log(`  Código: ${error.code}`);
    console.log(`  Mensaje: ${error.message}\n`);

    console.log('💡 Posibles causas:');
    console.log('  1. El servidor no está corriendo');
    console.log('  2. La API no está iniciada (pm2 status)');
    console.log('  3. Nginx no está configurado');
    console.log('  4. Firewall bloqueando el puerto 80');
    console.log('  5. No hay conectividad con 192.168.1.82\n');

    console.log('🔧 Soluciones:');
    console.log('  - En el servidor: pm2 status');
    console.log('  - En el servidor: sudo systemctl status nginx');
    console.log('  - Ping al servidor: ping 192.168.1.82');
    console.log('  - Ver logs: pm2 logs image-api');
});

request.setTimeout(5000, () => {
    console.log('⏱️  Timeout - El servidor no respondió en 5 segundos');
    request.destroy();
});
