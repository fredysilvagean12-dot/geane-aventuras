# REPORTE_PROYECTO.md — Geane Aventura (Android nativo)

> **Fecha:** 2026-12-17
> **Proyecto:** Geane Aventura
> **Paquete:** `com.geane.aventura`
> **Versión:** 1.0 (versionCode 1)
> **APK instalable:** `/sdcard/Download/GeaneAventura.apk`
> **AAB:** `/sdcard/Download/GeaneAventura.aab`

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
4. **Compilación.** Se compiló localmente en Termux con Gradle 8.9 y el SDK de
   Android de Termux. Para evitar el error de arquitectura se apuntó `aapt2`
   al binario nativo arm64 de Termux con
   `-Pandroid.aapt2FromMavenOverride=$PREFIX/bin/aapt2`.
   Se generaron APK debug, APK release y AAB release; el APK final se copió a
   `/sdcard/Download/GeaneAventura.apk` y el AAB a
   `/sdcard/Download/GeaneAventura.aab`.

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

### Compilar localmente en Termux

Requisitos: JDK 17+, Gradle 8.9, Android SDK con `platforms/android-34` y
`build-tools/34.0.0`, y `aapt2` de Termux (`pkg install aapt`).

```bash
cd ~/geane-aventuras/android
./build-termux.sh
```

El script usa:

```bash
gradle :app:assembleDebug :app:assembleRelease :app:bundleRelease \
  -Pandroid.aapt2FromMavenOverride="$PREFIX/bin/aapt2"
```

Salidas:

- `android/app/build/outputs/apk/debug/app-debug.apk`
- `android/app/build/outputs/apk/release/app-release.apk`
- `android/app/build/outputs/bundle/release/app-release.aab`

### Compilar en la nube

Subir el repositorio a GitHub y ejecutar el workflow **Build Android APK y AAB**.
Los APK/AAB quedan como artefactos descargables de la ejecución.

### Repositorio

`~/geane-aventuras` ya es un repositorio Git, pero **no tiene remote
configurado**, por lo que no existe todavía un enlace público de GitHub. Al
añadir `git remote add origin <URL>` y hacer push, el workflow compilará en la
nube.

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
