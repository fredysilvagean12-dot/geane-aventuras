# REPORTE.md — Geane Aventuras

> Documento de estado del proyecto. No existía ningún README, CHANGELOG ni reporte
> previo en la carpeta, así que este archivo se crea como registro oficial de avances.
>
> **Última actualización:** 2026-12-10

---

## 1. Ficha del proyecto

| Dato | Valor |
|------|-------|
| Nombre | Geane Aventuras |
| Género | Plataformas 2D estilo retro (homenaje a Super Mario) |
| Plataforma objetivo | Navegador / PWA instalable, optimizada para móvil en horizontal |
| Resolución lógica | 854 × 480 (16:9) |
| Tamaño de tile | 32 px |
| Niveles | 60 (30 fáciles + 30 difíciles) |
| Tecnología | HTML5 Canvas 2D + JavaScript vanilla (sin frameworks ni build) |
| Persistencia | `localStorage` (récord) |
| Audio | Web Audio API sintetizada (`js/audio.js`) |

## 2. Estructura de archivos

```
geane-aventuras/
├── index.html          # Pantallas, HUD, menús y controles táctiles
├── style.css           # Estilos retro, modales y D-pad
├── manifest.json       # Metadatos PWA (instalable, orientación horizontal)
├── sw.js               # Service Worker (caché offline v5)
├── favicon.png
├── icon-192.png
├── icon-512.png
├── generate_icons.py   # Generador de iconos
└── js/
    ├── audio.js        # Sonidos y música sintetizados
    ├── sprites.js      # Motor de sprites procedurales en canvas
    ├── entities.js     # Jugador, enemigos, monedas, bloques, partículas
    ├── levels.js       # Clase Level y los 60 niveles
    └── game.js         # Controlador principal, físicas, HUD y flujo de juego
```

## 3. Cómo ejecutar

- Abrir `index.html` directamente en un navegador moderno, o
- Servir la carpeta con un servidor local (`python3 -m http.server`) para probar la PWA y el Service Worker.
- En móvil: instalar desde el navegador como PWA y jugar en horizontal.

## 4. Controles

| Acción | Teclado | Táctil |
|--------|---------|--------|
| Mover a la izquierda | `←` / `A` | Botón ◀ del D-pad |
| Mover a la derecha | `→` / `D` | Botón ▶ del D-pad |
| Saltar | `↑` / `W` / `Espacio` | Botón **A / SALTAR** |
| Correr | `Shift` / `X` / `Z` / `J` | Botón **B / RUN** |
| Pausa | `P` / `Esc` | Botón ⏸ del HUD |

## 5. Mecánicas implementadas

### Movimiento y física
- Aceleración y fricción propias; velocidad de caminata **3.8**, de carrera **5.8**.
- Gravedad **0.36** por frame; velocidad de caída máxima **11**.
- Salto con altura variable: soltar el botón recorta el salto.
- **Coyote time** (6 frames) y **buffer de salto** (6 frames) para un control más justo.
- Colisiones con suelo, tuberías y bloques; límites del nivel y caída a pozos.

### Vida, daño y progreso
- Vidas iniciales: **5 en ambos modos** (fácil y difícil).
- Al recibir daño se pierde una vida y se obtiene invulnerabilidad temporal (90 frames) con parpadeo.
- Caer a un pozo cuesta una vida y reaparece en el último checkpoint.
- **Checkpoints** cada ~700 px, activados al pasar por ellos.
- Temporizador de **400 s**; al agotarse el tiempo se pierde una vida.
- **Bonus de tiempo** al completar el nivel: 50 puntos por segundo restante.
- Récord guardado en `localStorage` (`geane_high_score`).

### Puntaje y monedas
- Moneda normal: recogida directa.
- Bloque `?`: +100 puntos y una moneda.
- Ladrillo rompible: +50 puntos y partículas de escombros.
- Pisar enemigo: +200 puntos.
- **100 monedas = 1 vida extra (1UP).**

### Entidades y obstáculos
- **Geane (jugador):** sprite procedural animado (idle, run, jump, fall, victory), con coletas, vestido y nombre flotante.
- **Goomba:** patrulla, se puede pisar.
- **Koopa (tortuga):** patrulla, se puede pisar. Su sprite ahora mira hacia donde camina.
- **Spiky (escarabajo con pinchos):** no se puede pisar; hace daño.
- **Paratroopa y murciélago:** enemigos voladores con patrulla aérea y vaivén; se pueden pisar y entonces pierden las alas.
- **Piranha:** sale y entra de las tuberías; no se puede pisar.
- **Monedas:** animadas con giro.
- **Bloques `?` / ladrillos:** interactivos, se golpean desde abajo.
- **Pinchos:** hacen daño.
- **Tuberías:** sólidas, algunas con planta piraña.
- **Bandera y castillo:** meta del nivel con secuencia de victoria (deslizarse por el mástil, caminar al castillo y completar).

### Flujo de juego
- Estados: `MENU`, `PLAYING`, `PAUSED`, `LEVEL_CLEAR`, `GAME_OVER`, `VICTORY`.
- Selector de nivel (1-30), selector de dificultad (FÁCIL / DIFÍCIL), pausa, reintentar, volver al menú.
- HUD con puntaje, monedas, nivel, tiempo, vidas y dificultad.
- Pantalla de victoria al completar el nivel 30 de la dificultad.
- PWA offline mediante Service Worker y `manifest.json`.

## 6. Temas (biomas)

| Tema | Nombre | Elementos visuales |
|------|--------|--------------------|
| 1 | Pradera | Cielo azul, colinas, nubes, suelo de césped |
| 2 | Caverna | Fondo oscuro, cristales, piedra azul |
| 3 | Volcán | Cielo rojizo, lava, basalto |
| 4 | Desierto | Dunas, arena y cactus |
| 5 | Nieve / Hielo | Copos, hielo y montañas nevadas |
| 6 | Noche | Estrellas, cielo nocturno y piedra lunar |

## 7. Los 60 niveles

Cada nivel se genera en `js/levels.js` (30 casos para `easy` y 30 para `hard`).
Totales actuales: **1.783 monedas** y **605 enemigos** repartidos entre los 60 niveles (incluidos **94 voladores**).

### Niveles fáciles (1-30)
| # | Nombre | Ancho | Monedas | Enemigos | Tuberías | Bloques | Pinchos |
|---|--------|-------|---------|----------|----------|---------|---------|
| 1 | **Mundo 1-1: Valle Soleado** | 3200 px | 7 | 4 | 2 | 4 | 0 |
| 2 | **Mundo 1-2: Colinas Verdes** | 3300 px | 14 | 5 | 2 | 5 | 0 |
| 3 | **Mundo 1-3: Praderas con Gaps** | 3300 px | 16 | 5 | 3 | 6 | 0 |
| 4 | **Mundo 1-4: Laderas Floridas** | 3400 px | 25 | 6 | 3 | 6 | 0 |
| 5 | **Mundo 1-5: Fin de Pradera** | 3500 px | 17 | 8 | 4 | 9 | 0 |
| 6 | **Mundo 2-1: Entrada a la Caverna** | 3400 px | 17 | 6 | 3 | 7 | 0 |
| 7 | **Mundo 2-2: Cristales Azules** | 3400 px | 19 | 7 | 3 | 5 | 0 |
| 8 | **Mundo 2-3: Pasaje Oscuro** | 3500 px | 31 | 8 | 3 | 7 | 0 |
| 9 | **Mundo 2-4: Profundidades** | 3600 px | 18 | 9 | 3 | 5 | 0 |
| 10 | **Mundo 2-5: Fin de Caverna** | 3700 px | 27 | 9 | 4 | 8 | 0 |
| 11 | **Mundo 3-1: Dunas de Arena** | 3400 px | 28 | 6 | 3 | 6 | 0 |
| 12 | **Mundo 3-2: Calor del Desierto** | 3500 px | 17 | 7 | 3 | 6 | 0 |
| 13 | **Mundo 3-3: Oasis Perdido** | 3500 px | 23 | 7 | 3 | 8 | 2 |
| 14 | **Mundo 3-4: Tormenta de Arena** | 3600 px | 17 | 8 | 3 | 7 | 3 |
| 15 | **Mundo 3-5: Fin del Desierto** | 3700 px | 28 | 8 | 4 | 9 | 4 |
| 16 | **Mundo 4-1: Cumbres Heladas** | 3400 px | 22 | 6 | 3 | 5 | 0 |
| 17 | **Mundo 4-2: Glaciar Azul** | 3500 px | 17 | 8 | 3 | 7 | 3 |
| 18 | **Mundo 4-3: Tundra Blanca** | 3600 px | 29 | 8 | 3 | 7 | 4 |
| 19 | **Mundo 4-4: Ventisca** | 3700 px | 28 | 9 | 3 | 8 | 5 |
| 20 | **Mundo 4-5: Montaña de Hielo** | 3800 px | 30 | 10 | 4 | 9 | 7 |
| 21 | **Mundo 5-1: Cielo Nocturno** | 3500 px | 32 | 9 | 3 | 6 | 2 |
| 22 | **Mundo 5-2: Estrellas Fugaces** | 3600 px | 19 | 10 | 3 | 7 | 5 |
| 23 | **Mundo 5-3: Galaxia Oscura** | 3700 px | 32 | 10 | 3 | 9 | 8 |
| 24 | **Mundo 5-4: Nebulosa Violeta** | 3800 px | 30 | 11 | 4 | 8 | 9 |
| 25 | **Mundo 5-5: Coloso Nocturno** | 4000 px | 33 | 11 | 4 | 10 | 15 |
| 26 | **Mundo 6-1: Volcán Dormido** | 3600 px | 23 | 10 | 3 | 7 | 8 |
| 27 | **Mundo 6-2: Ríos de Lava** | 3700 px | 20 | 11 | 3 | 9 | 10 |
| 28 | **Mundo 6-3: Caldera** | 3900 px | 34 | 11 | 4 | 9 | 17 |
| 29 | **Mundo 6-4: Inferno** | 4200 px | 35 | 12 | 4 | 11 | 21 |
| 30 | **Mundo 6-5: Corazón Volcánico** | 4500 px | 37 | 13 | 5 | 13 | 32 |

### Niveles difíciles (1-30)
| # | Nombre | Ancho | Monedas | Enemigos | Tuberías | Bloques | Pinchos |
|---|--------|-------|---------|----------|----------|---------|---------|
| 1 | **Difícil 1-1: Caverna Hostil** | 3500 px | 21 | 8 | 3 | 5 | 12 |
| 2 | **Difícil 1-2: Laberinto de Piedra** | 3600 px | 17 | 9 | 3 | 7 | 21 |
| 3 | **Difícil 1-3: Pasaje Peligroso** | 3700 px | 32 | 9 | 3 | 8 | 24 |
| 4 | **Difícil 1-4: Abismo Profundo** | 3800 px | 21 | 10 | 4 | 9 | 27 |
| 5 | **Difícil 1-5: Fin de la Oscuridad** | 4000 px | 35 | 12 | 4 | 12 | 30 |
| 6 | **Difícil 2-1: Volcán de Fuego** | 3600 px | 19 | 11 | 3 | 7 | 30 |
| 7 | **Difícil 2-2: Lava Interminable** | 3700 px | 34 | 11 | 4 | 8 | 30 |
| 8 | **Difícil 2-3: Grieta Ardiente** | 3900 px | 22 | 12 | 4 | 10 | 33 |
| 9 | **Difícil 2-4: Montaña Ígnea** | 4100 px | 35 | 12 | 4 | 10 | 36 |
| 10 | **Difícil 2-5: Volcán Final** | 4300 px | 37 | 11 | 5 | 11 | 48 |
| 11 | **Difícil 3-1: Noche Eterna** | 3700 px | 34 | 10 | 3 | 7 | 30 |
| 12 | **Difícil 3-2: Abismo Sideral** | 3900 px | 22 | 11 | 4 | 10 | 33 |
| 13 | **Difícil 3-3: Constelación Oscura** | 4000 px | 37 | 11 | 4 | 10 | 36 |
| 14 | **Difícil 3-4: Universo Hostil** | 4200 px | 35 | 11 | 5 | 11 | 48 |
| 15 | **Difícil 3-5: Colapso Estelar** | 4500 px | 48 | 12 | 5 | 13 | 52 |
| 16 | **Difícil 4-1: Dunas Malditas** | 3800 px | 22 | 11 | 3 | 7 | 36 |
| 17 | **Difícil 4-2: Desierto de Fuego** | 4000 px | 36 | 11 | 4 | 10 | 36 |
| 18 | **Difícil 4-3: Vórtice Arenoso** | 4100 px | 35 | 12 | 4 | 10 | 39 |
| 19 | **Difícil 4-4: Tormenta Perpetua** | 4300 px | 48 | 12 | 5 | 11 | 52 |
| 20 | **Difícil 4-5: Desierto Infernal** | 4500 px | 50 | 13 | 5 | 12 | 56 |
| 21 | **Difícil 5-1: Glaciar Mortal** | 3900 px | 22 | 12 | 4 | 8 | 39 |
| 22 | **Difícil 5-2: Tundra del Juicio** | 4100 px | 37 | 13 | 4 | 11 | 39 |
| 23 | **Difícil 5-3: Avalancha de Hielo** | 4200 px | 35 | 13 | 4 | 10 | 42 |
| 24 | **Difícil 5-4: Colapso Glacial** | 4400 px | 50 | 13 | 5 | 11 | 56 |
| 25 | **Difícil 5-5: Montaña de Cristal** | 4700 px | 51 | 14 | 5 | 14 | 60 |
| 26 | **Difícil 6-1: Pradera Infernal** | 4000 px | 32 | 13 | 4 | 9 | 39 |
| 27 | **Difícil 6-2: Colinas del Caos** | 4300 px | 48 | 13 | 5 | 11 | 56 |
| 28 | **Difícil 6-3: Valle Prohibido** | 4600 px | 38 | 14 | 5 | 12 | 60 |
| 29 | **Difícil 6-4: Horizonte del Fin** | 4800 px | 51 | 14 | 5 | 15 | 60 |
| 30 | **Difícil 6-5: La Prueba Final** | 5000 px | 54 | 15 | 5 | 17 | 64 |

## 8. Correcciones aplicadas (2026-12-10)

### 8.1 Reubicación de banderas, monedas y enemigos
**Problema:** en 58 de los 60 niveles había banderas/castillos, monedas o enemigos
superpuestos con tuberías, bloques, pinchos o terreno, o directamente sobre pozos
sin suelo (inalcanzables).

**Diagnóstico inicial** (script que construye los 60 niveles y comprueba
intersecciones de rectángulos):

- 172 monedas dentro de geometría.
- 165 enemigos dentro de geometría o sin suelo bajo sus pies.
- 27 banderas/castillos superpuestos.

**Solución:** se añadió un saneamiento automático en `js/levels.js`
(`sanitizePlacements()`, ejecutado al final de `buildLevel()`):

- `_sanitizeCoins()`: mueve cada moneda conflictiva a la posición libre más cercana,
  manteniendo altura alcanzable (≤ 250 px sobre una superficie) y sin salir del nivel.
- `_sanitizeEnemies()`: recoloca cada enemigo conflictivo sobre suelo firme y libre,
  buscando primero cerca de su posición original.
- `_sanitizeFlag()`: si la bandera o el castillo chocan con tuberías, bloques,
  pinchos o escaleras, o no tienen suelo bajo su base, se mueve la bandera al tramo
  de suelo libre más cercano hacia la izquierda y el castillo la acompaña.

**Resultado verificado:** 0 monedas, 0 enemigos y 0 banderas/castillos en conflicto
en los 60 niveles. Ninguna moneda quedó oculta y ningún enemigo fue desactivado.
Las monedas y enemigos siguen siendo alcanzables.

### 8.2 Actualización de caché PWA
- Se subió `CACHE_NAME` en `sw.js` de `geane-aventuras-v5` a `geane-aventuras-v6`
  para que los jugadores con la PWA instalada reciban los archivos JS corregidos
  (el Service Worker usa estrategia cache-first).

### 8.3 Orientación del sprite de la tortuga (Koopa)
- `Enemy` ahora guarda `facingRight`, actualizado según `vx` en cada frame.
- `Enemy.draw()` pasa esa dirección a `drawKoopa()`.
- `drawKoopa()` en `js/sprites.js` voltea el sprite horizontalmente con
  `ctx.scale(-1, 1)` cuando camina hacia la izquierda. El dibujo original mira a la
  derecha, así que la cabeza apunta siempre en el sentido del movimiento.

## 9. Nuevas mejoras (segunda tanda, 2026-12-10)

### 9.1 Fondos temáticos con detalle y parallax
Se ampliaron los seis fondos de `js/levels.js` con varias capas decorativas que se dibujan **detrás de las plataformas**, cada una con su propio factor de parallax para dar profundidad sin confundirse con los obstáculos:

| Tema | Capas añadidas |
|------|----------------|
| Pradera | Sol, montañas lejanas, nubes procedurales, colinas medias y arbustos cercanos. |
| Caverna / subterráneo | Muro de ladrillos, columnas con antorchas parpadeantes, estalactitas, estalagmitas y cristales luminosos. |
| Volcán | Volcanes lejanos con lava, montañas, humo, resplandor de lava, burbujas, brasas y rocas de obsidiana. |
| Desierto | Pirámides con cara iluminada, dos capas de dunas, cactus y rocas. |
| Nieve / hielo | Montañas nevadas con cumbres blancas, pinos nevados, nubes invernales y copos. |
| Noche | Estrellas titilantes, luna con cráteres, silueta de montañas, niebla y luciérnagas. |

La repetición se hace con `_parallax()` y variación determinista (`_hash01()`), de modo que la decoración no parpadea al mover la cámara.

### 9.2 Enemigos voladores
- Nuevos tipos `paratroopa` (tortuga con alas) y `bat` (murciélago), elegidos según el bioma: murciélago en caverna, volcán y noche; paratroopa en pradera, desierto y nieve.
- Vuelan con patrulla horizontal y vaivén senoidal, rebotan en muros/bordes y voltean su sprite según la dirección.
- Se pueden derrotar saltando encima: al pisarlas pierden las alas y caen como enemigo caminante.
- Distribución: desde el nivel 1, con 1 volador (niveles 1-4), 2 (5-9), 1 (10-19), 2 (20-29) y 3 (nivel 30) por nivel. **94 enemigos voladores** en total entre las dos dificultades.

### 9.3 Cinco vidas en modo Difícil
`js/game.js` ahora inicia con **5 vidas en ambos modos** (antes Difícil tenía 2). La dificultad sigue marcada por el tiempo, la velocidad y la densidad de enemigos/pinchos.

### 9.4 Caché PWA
`CACHE_NAME` en `sw.js` subió a `geane-aventuras-v7` para entregar los JS actualizados a instalaciones existentes.

## 10. Correcciones puntuales (tercera tanda, 2026-12-11)

### 10.1 Monedas sobre pinchos
Se afinó `_sanitizeCoins()` en `js/levels.js` con `_coinOverSpike()`. Una moneda se considera conflictiva **solo** si su centro cae sobre el ancho de un pincho y está a 96 px (3 tiles) o menos por encima de él. Las monedas altas, las que forman arcos de salto normales y las que ya estaban bien colocadas no se tocan.

- Monedas reubicadas: **214** (en 36 niveles, incluido el nivel 5 en DIFÍCIL).
- Monedas ocultas por falta de hueco: **0**.
- Movimientos injustificados (monedas movidas sin estar sobre un pincho): **0**.
- Comprobación final: **0 monedas quedan sobre pinchos** con ese criterio.

### 10.2 Enemigos voladores en los niveles 1-9
`_addFlyingEnemies()` ahora también coloca voladores al inicio de la aventura: **1** en los niveles 1-4 y **2** en los niveles 5-9 (incluye Nivel 1 y Nivel 5). La distribución del nivel 10 en adelante se mantiene intacta (1, 2 y 3 respectivamente).

### 10.3 Vidas en Difícil
Revisión completa: `Player` inicia con 5 vidas y `Game.startLevel()` vuelve a fijar `this.player.lives = 5` en cada partida nueva, al pasar de nivel y al reintentar. No existe ninguna partida guardada en `localStorage` (solo se guarda el récord `geane_high_score`), ni otra variable que escriba 2 vidas. El valor 2 que se veía en el Nivel 5 provenía del `game.js` antiguo todavía servido por la caché del Service Worker; con la caché v8 el navegador carga la versión de 5 vidas.

### 10.4 Caché PWA
`CACHE_NAME` en `sw.js` subió de `geane-aventuras-v7` a `geane-aventuras-v8` para forzar la actualización inmediata.

## 11. Mejora de jugabilidad (2026-12-11): aceleración con RUN

El botón **B (RUN)** ya activaba `keys.run` al mantenerlo presionado, tanto en pantalla (táctil, por identificador de dedo) como con **Shift / X / Z / J** en teclado. Lo que faltaba era la transición al soltarlo:

- `js/entities.js`: la velocidad máxima horizontal es **3.8** al caminar y **5.8** al correr (≈1.53x), mientras se mueva a izquierda o derecha.
- Al soltar RUN, la velocidad ya no se recorta de golpe: ahora desciende progresivamente (`overspeedDecel = 0.22` por frame) hasta volver a 3.8 en unos 10 frames.
- El estado se limpia correctamente al perder el foco de la ventana (`blur`), por lo que el botón no se queda “pegado”.
- `CACHE_NAME` en `sw.js` subió de `geane-aventuras-v8` a `geane-aventuras-v9`.

## 12. Verificación realizada

- Sintaxis validada con `node --check` en `js/audio.js`, `js/entities.js`,
  `js/game.js`, `js/levels.js`, `js/sprites.js` y `sw.js`.
- Los 60 niveles se construyen sin errores en Node.
- Prueba de colocaciones: `TOTAL issues: { coins: 0, enemies: 0, flags: 0 }`,
  `levels affected: 0`.
- Fondo dibujado con un contexto simulado en los 60 niveles (3 posiciones de cámara)
  sin errores de ejecución.
- 94 enemigos voladores distribuidos desde el nivel 1; ninguno fuera de los
  límites ni dentro de geometría sólida.
- Al pisar un enemigo volador, pierde las alas y se convierte en caminante.
- Ninguna moneda queda sobre pinchos, dentro de bloques/tuberías o sin superficie
  alcanzable; no se ocultó ninguna moneda.
- Vidas en Difícil verificadas en código: 5 al iniciar, al cambiar de nivel y al
  reintentar; no hay partidas guardadas en `localStorage`.
- RUN simulado en ambos sentidos: 40 frames mantenido alcanza `vx = 5.80`
  (≈1.53x); al soltar baja de forma progresiva (5.58 → 3.80 en ~10 frames).

## 13. Registro de avances / pendientes

- [x] 60 niveles completos (30 fáciles + 30 difíciles) con 6 biomas.
- [x] Física de plataformas, enemigos, bloques, monedas, pinchos, checkpoints y meta.
- [x] Controles táctiles, pausa, HUD y selector de nivel/dificultad.
- [x] PWA instalable con funcionamiento offline.
- [x] Saneamiento de colocaciones en los 60 niveles.
- [x] Volteo del sprite de Koopa según su dirección.
- [x] Fondos temáticos con capas de parallax en los 6 biomas.
- [x] Enemigos voladores (Paratroopa / murciélago) desde el nivel 10.
- [x] 5 vidas iniciales también en modo Difícil (confirmado en todos los flujos).
- [x] Monedas sobre pinchos reubicadas sin tocar las correctas.
- [x] Voladores también en los niveles 1-9.
- [x] Botón B (RUN) acelera a 5.8 y vuelve suavemente a 3.8 al soltarlo.
- [x] Documentación del estado del proyecto (este reporte).
- [ ] Configurar repositorio remoto de GitHub (la carpeta no tenía ningún remoto;
      el commit local queda preparado).
