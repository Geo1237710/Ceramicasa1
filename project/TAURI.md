# Ceramicasa - Instalador de escritorio (Tauri)

Tauri está configurado para generar el instalador de la aplicación de escritorio.

## Requisitos

- **Node.js** y npm (ya en uso)
- **Rust**: instalado con `rustup` (ya instalado con winget)
- **Windows**: WebView2 (viene en Windows 11; en Windows 10 puede instalarse automáticamente)

## Comandos

```bash
# Desarrollo: abre la app en ventana de escritorio con recarga en caliente
npm run tauri:dev

# Generar instalador (.exe en Windows, .dmg/.app en macOS, .deb/.AppImage en Linux)
npm run tauri build
```

Tras `npm run tauri build`, el instalador queda en:

- **Windows**: `src-tauri/target/release/bundle/nsis/Ceramicasa_0.1.0_x64-setup.exe` (o en `msi/` según configuración)
- **macOS**: `src-tauri/target/release/bundle/dmg/` o `.app`
- **Linux**: `src-tauri/target/release/bundle/deb/` o `appimage/`

## Si la compilación falla con "Control de aplicaciones bloqueó este archivo"

Windows puede estar bloqueando los ejecutables que genera Rust. Prueba:

1. Ejecutar la terminal (PowerShell o CMD) **como administrador** y correr `npm run tauri build` desde la carpeta `project`.
2. O añadir una exclusión en **Seguridad de Windows** para la carpeta del proyecto (o para `src-tauri/target`).
3. O usar **Developer Command Prompt** de Visual Studio si lo tienes instalado.

## Estructura

- `src-tauri/`: código Rust y configuración de Tauri (ventana, bundle, identificador).
- `vite.config.ts`: configurado con puerto 5173 y opciones para Tauri.
- La app web (React) se compila con `vite build` y Tauri la sirve en una ventana nativa.
