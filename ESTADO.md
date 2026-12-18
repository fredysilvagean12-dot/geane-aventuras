# ESTADO.md

**Última actualización:** 2026-12-18

## Lo completado

- Diagnóstico del cierre al abrir la app Android (`com.geane.aventura`) en Android 16 (SDK 36):
  - `MainActivity.java`: movido `hideSystemUi()` después de `setContentView(gameView)` y diferido con `gameView.post(this::hideSystemUi)` para no acceder a `WindowInsetsController` antes de adjuntar la vista.
  - `GameView.java`: añadida protección de ciclo de vida del `SurfaceHolder` (`lifecycleLock`, `surfaceReady`, `surface.isValid()`), cálculo seguro de escala desde el `Canvas`, espera limpia de hilo y captura de `IllegalArgumentException`/`IllegalStateException` en `lockCanvas()`/`unlockCanvasAndPost()` durante la transición inicial a `sensorLandscape`.
  - `Game.java`: sincronización (`stateLock`) entre eventos táctiles del hilo UI y el bucle de actualización/dibujado, además de reutilización de objetos gráficos (`LinearGradient`, `Typeface`, `RectF`).
  - `SpriteRenderer.java`: `saveLayerAlpha` acotado a las dimensiones de la jugadora.
  - Movido `windowLayoutInDisplayCutoutMode` de `res/values-v27/styles.xml` a `res/values-v28/styles.xml`.
- Documentación actualizada en `REPORTE_PROYECTO.md`.

## Archivos modificados

- `android/app/src/main/java/com/geane/aventura/MainActivity.java`
- `android/app/src/main/java/com/geane/aventura/GameView.java`
- `android/app/src/main/java/com/geane/aventura/Game.java`
- `android/app/src/main/java/com/geane/aventura/SpriteRenderer.java`
- `android/app/src/main/res/values-v28/styles.xml` (movido desde `res/values-v27/styles.xml`)
- `REPORTE_PROYECTO.md`
- `ESTADO.md`

## Siguiente paso exacto

1. Subir el commit a GitHub (`fredysilvagean12-dot/geane-aventuras`) y verificar en GitHub Actions que compilen en verde `GeaneAventura-APK` y `GeaneAventura-AAB`.
2. Descargar el nuevo `app-release.apk` compilado por GitHub Actions e instalarlo en el dispositivo (desinstalando previamente la versión anterior si fuera necesario).
