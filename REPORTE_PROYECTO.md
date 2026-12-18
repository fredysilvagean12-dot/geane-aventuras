# REPORTE_PROYECTO.md — Geane Aventura (Android nativo)

> **Fecha:** 2026-12-18
> **Proyecto:** Geane Aventura
> **Paquete:** `com.geane.aventura`
> **Versión:** 1.0 (versionCode 1)
> **Repositorio GitHub:** https://github.com/fredysilvagean12-dot/geane-aventuras

---

## 1. Resumen de creación

El punto de partida fue el juego web/PWA que ya existía en `~/geane-aventuras`
(Canvas 2D + JavaScript, 60 niveles). Se convirtió en una aplicación Android
nativa en Java usando `SurfaceView` + `Canvas`, sin WebView y sin librerías
externas de juego.

Pasos realizados:

1. **Íconos.** Se generaron `ic_launcher.png` y `ic_launcher_round.png` en
   `mipmap-mdpi` (48 px), `hdpi` (72), `xhdpi` (96), `xxhdpi` (144) y
   `xxxhdpi` (192), recortando la imagen a cuadrado 1:1 centrado.
   **Nota:** `/sdcard/Download/imagen.png` no existía en el dispositivo. Se usó
   como fuente `icon-512.png`, el ícono cuadrado del propio juego. Si el usuario
   coloca `imagen.png`, los íconos pueden regenerarse con el mismo procedimiento.
2. **Estructura Android.** Proyecto Gradle con AGP 8.5.2, `compileSdk 34`,
   `minSdk 21`, `targetSdk 34`, Java 17, `AndroidManifest.xml` con el ícono,
   orientación horizontal (`sensorLandscape`) y tema a pantalla completa.
3. **Port nativo del juego.** Se extrajeron los 60 niveles del motor web a
   `assets/levels.json` con `android/tools/extract_levels.js` (Node.js) y se
   reimplementaron en Java la física del jugador, enemigos, bloques, monedas,
   checkpoints, bandera/castillo, cámara, HUD, menús, pausa, game over y
   victoria. Todos los sprites se dibujan proceduralmente con `Canvas`.
4. **Corrección de cierre inmediato al abrir y compilación en la nube.**
   - En `MainActivity.java`: se movió `hideSystemUi()` después de `setContentView(gameView)` y `gameView.post(this::hideSystemUi)`, evitando acceder a `getInsetsController()` antes de inicializar la vista raíz en Android 11–16.
   - En `GameView.java`: se añadió sincronización del ciclo de vida (`lifecycleLock`, `surfaceReady`, `surface.isValid()`), cálculo de escala en `updateViewport`, espera segura al detener el hilo de render y manejo de excepciones (`IllegalArgumentException` / `IllegalStateException`) en `lockCanvas()` / `unlockCanvasAndPost()` durante la rotación inicial a `sensorLandscape`.
   - En `Game.java`: se añadió sincronización (`stateLock`) entre eventos táctiles (hilo UI) y `update()` / `render()` (hilo de juego), además de preasignar `LinearGradient`, `Typeface` y rectángulos reutilizables.
   - En `SpriteRenderer.java`: se acotó `saveLayerAlpha` al área de la jugadora.
   - Se movió `windowLayoutInDisplayCutoutMode` de `values-v27` a `values-v28`.
   - Se configuró la compilación automática en GitHub Actions (`.github/workflows/build.yml`) para generar el APK y el AAB sin compilar localmente en Termux.

---

## 2. Arquitectura y carpetas

```
geane-aventuras/
├── .github/workflows/build.yml          # CI: compila APK + AAB en GitHub Actions
├── android/
│   ├── settings.gradle                 # Módulo :app y repositorios
│   ├── build.gradle                    # AGP 8.5.2
│   ├── gradle.properties
│   ├── local.properties                # Ruta del SDK (no se versiona)
│   ├── build-termux.sh                # Compilación local con aapt2 nativo
│   ├── tools/extract_levels.js        # Genera assets/levels.json desde js/levels.js
│   └── app/
│       ├── build.gradle                # Configuración de la app y firma
│       └── src/main/
│           ├── AndroidManifest.xml
│           ├── assets/levels.json      # 60 niveles (30 fáciles + 30 difíciles)
│           ├── res/mipmap-*/ic_launcher.png
│           ├── res/values/strings.xml
│           ├── res/values/styles.xml
│           ├── res/values-v28/styles.xml
│           └── java/com/geane/aventura/
│               ├── MainActivity.java     # Actividad inmersiva horizontal
│               ├── GameView.java         # SurfaceView + bucle fijo a 60 FPS
│               ├── Game.java             # Estados, menús, HUD, cámara, input
│               ├── Level.java            # Datos del nivel, colisiones, fondo
│               ├── Player.java           # Física y animación de Geane
│               ├── Enemy.java            # Goomba, Koopa, Spiky, voladores
│               ├── Block.java            # Bloques ? y ladrillos
│               ├── Coin.java
│               ├── Particle.java
│               ├── FloatingText.java
│               ├── PoppingCoin.java
│               ├── Keys.java
│               └── SpriteRenderer.java   # Todos los gráficos con Canvas
├── REPORTE_PROYECTO.md
└── ESTADO.md
```

---

## 3. Códigos y librerías utilizadas

| Elemento | Detalle |
|---|---|
| Lenguaje | Java 17 |
| Build | Gradle 8.9 + Android Gradle Plugin 8.5.2 |
| SDK | Android SDK 34, build-tools 34.0.0 |
| Render | `android.view.SurfaceView`, `SurfaceHolder`, `android.graphics.Canvas` |
| Datos | `org.json` (incluido en Android) para `levels.json` |
| Persistencia | `SharedPreferences` para el récord |
| Librerías externas | Ninguna |
| Íconos | Generados con Python + Pillow a partir de `icon-512.png` |
| CI | GitHub Actions: JDK 17, Android SDK y Gradle 8.9 |

Fragmentos clave:

- Bucle de juego en `GameView.run()`: acumulador de tiempo con paso fijo de
  16,67 ms y dibujado en `Canvas` escalado a la pantalla.
- Física del jugador en `Player.update()`: aceleración, fricción, coyote time,
  buffer de salto, salto variable, gravedad y colisiones por tiles.
- Colisiones del escenario en `Level.isSolid()`: rejilla booleana de sólidos +
  bloques dinámicos.
- Datos de nivel en `levels.json`: tiles, bloques, monedas, enemigos, tuberías,
  pinchos, checkpoints, bandera y castillo.

### Pantalla y orientación

- Es un videojuego de plataformas: se eligió **horizontal
  (`sensorLandscape`)** y **pantalla completa inmersiva** (se ocultan barra de
  estado y navegación), como indica la regla de diseño para juegos.
- Los controles táctiles se mantienen separados de los bordes (≥ 18 px) para
  no chocar con los gestos del sistema.

### Flujo de GitHub Actions

`.github/workflows/build.yml` se ejecuta en `push` a `main`/`master` o manualmente
(`workflow_dispatch`). Configura JDK 17, Android SDK y Gradle 8.9, ejecuta
`gradle :app:assembleRelease :app:bundleRelease` dentro de `android/` y publica
los artefactos `GeaneAventura-APK` y `GeaneAventura-AAB`.

---

## 4. Guía de uso y compilación

### Instalar y jugar

1. Copiar o abrir `/sdcard/Download/GeaneAventura.apk` en el teléfono.
2. Permitir “Instalar aplicaciones desconocidas” para el gestor de archivos.
3. Instalar y abrir **Geane Aventura**.
4. Elegir dificultad (FÁCIL / DIFÍCIL), nivel (1–30) y pulsar **JUGAR**.
5. Controles táctiles: ◀ ▶ mover, **A** saltar, **B** correr. En el HUD, el
   botón superior derecho pausa.

### Compilar en la nube (GitHub Actions)

Cada push a `main` dispara el workflow **Build Android APK y AAB** (`.github/workflows/build.yml`), generando dos artefactos descargables desde la pestaña **Actions** del repositorio:

- `GeaneAventura-APK` (`app-release.apk`)
- `GeaneAventura-AAB` (`app-release.aab`)

### Repositorio

- https://github.com/fredysilvagean12-dot/geane-aventuras

---

## 5. Verificación realizada

```
package: name='com.geane.aventura' versionCode='1' versionName='1.0'
sdkVersion:'21'  targetSdkVersion:'34'
application-label:'Geane Aventura'
launchable-activity: name='com.geane.aventura.MainActivity'
Firma APK: V2 Signer (Android Debug) → APK instalable
Contenido: assets/levels.json (60 niveles) + mipmap-* (5 densidades)
```

Tamaños aproximados: APK release 221 KB, AAB release 218 KB.

SHA-256:

```
a6d28dfcf1f1e0da84df63737f3565b837b67a0ee0ef30e910047de84c2fcb20  GeaneAventura.apk
43bce2d82663b180a0decd4a409f14440dafa69d61614252c26fac9f5a63b016  GeaneAventura.aab
```

---

## 6. Limitaciones conocidas

- El ícono se generó desde `icon-512.png` porque `imagen.png` no existía.
- No se portó el audio sintetizado del juego web; la jugabilidad y los gráficos
  sí son nativos.
- El APK/AAB release está firmado con la clave de depuración para poder
  instalarse y probarse. Para publicar en Google Play hay que generar un
  keystore propio y configurar la firma de release.
- El AAB no está preparado para Play Store hasta sustituir esa firma.
