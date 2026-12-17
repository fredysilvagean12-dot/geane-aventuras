# ESTADO.md

**Última actualización:** 2026-12-17

## Lo completado

- Íconos `ic_launcher.png` y `ic_launcher_round.png` generados en mipmap-mdpi,
  hdpi, xhdpi, xxhdpi y xxxhdpi desde `icon-512.png` (porque
  `/sdcard/Download/imagen.png` no existía).
- Proyecto Android nativo en `android/` (Java 17, AGP 8.5.2, Gradle 8.9,
  compileSdk/targetSdk 34, minSdk 21).
- Juego portado de forma nativa con SurfaceView + Canvas: 60 niveles
  (`assets/levels.json`), física del jugador, enemigos, bloques, monedas,
  checkpoints, bandera/castillo, cámara, HUD, menú, pausa, game over y victoria.
- Pantalla completa inmersiva en horizontal (`sensorLandscape`).
- Controles táctiles multi-touch (◀ ▶ A B) con márgenes de seguridad.
- Compilación local verificada en Termux con `aapt2` nativo:
  - APK debug: `android/app/build/outputs/apk/debug/app-debug.apk`
  - APK release: `android/app/build/outputs/apk/release/app-release.apk`
  - AAB release: `android/app/build/outputs/bundle/release/app-release.aab`
- Copias finales:
  - `/sdcard/Download/GeaneAventura.apk`
  - `/sdcard/Download/GeaneAventura.aab`
- Workflow de GitHub Actions creado en `.github/workflows/build.yml`.
- Documentación: `REPORTE_PROYECTO.md`.

## Archivos modificados / creados

- `android/` (proyecto completo: Gradle, manifest, recursos, Java, assets, tools)
- `.github/workflows/build.yml`
- `REPORTE_PROYECTO.md`
- `ESTADO.md`
- `/sdcard/Download/GeaneAventura.apk` (fuera del repositorio)
- `/sdcard/Download/GeaneAventura.aab` (fuera del repositorio)

## Siguiente paso exacto

1. Instalar `/sdcard/Download/GeaneAventura.apk` en el teléfono y probar el
   juego (menú, nivel 1, controles, pausa).
2. Si se desea el ícono definitivo: copiar la imagen a
   `/sdcard/Download/imagen.png` y volver a generar los mipmap con Pillow.
3. Configurar el remote de GitHub (`git remote add origin <URL>`), hacer push
   y descargar los artefactos del workflow **Build Android APK y AAB**.
4. Para publicar en Play Store: crear un keystore propio y reemplazar la firma
   de release (ahora usa la firma de depuración).
