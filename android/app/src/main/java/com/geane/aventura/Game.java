package com.geane.aventura;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.util.Log;
import android.view.MotionEvent;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;

/**
 * Controlador principal de Geane Aventura para Android.
 * Resolución lógica 854x480 (16:9) escalada a la pantalla real por GameView.
 */
public class Game {

    public static final int WIDTH = 854;
    public static final int HEIGHT = 480;

    private static final String STATE_MENU = "MENU";
    private static final String STATE_PLAYING = "PLAYING";
    private static final String STATE_PAUSED = "PAUSED";
    private static final String STATE_LEVEL_CLEAR = "LEVEL_CLEAR";
    private static final String STATE_GAME_OVER = "GAME_OVER";
    private static final String STATE_VICTORY = "VICTORY";

    private static final String TAG = "GeaneGame";
    private static final int MAX_LEVELS = 30;

    private final Object stateLock = new Object();
    private final Context context;
    private final SharedPreferences prefs;
    private final Map<String, JSONObject> levelData = new HashMap<>();
    private final LinearGradient menuGradient = new LinearGradient(
            0, 0, 0, HEIGHT, 0xFF1A237E, 0xFF5C94FC, Shader.TileMode.CLAMP);
    private final Typeface monoBold = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD);
    private final RectF buttonDrawRect = new RectF();
    private final RectF hudBarRect = new RectF(8, 6, WIDTH - 8, 44);
    private final RectF panelRect = new RectF();

    private String state = STATE_MENU;
    private String difficulty = "easy";
    private int startLevelIndex = 1;
    private int currentLevelIndex = 1;

    private int score;
    private int coins;
    private float time = 400;
    private int timerTick;
    private int highScore;

    private Player player;
    private Level level;
    private float cameraX;

    private final Keys keys = new Keys();
    public final List<FloatingText> floatingTexts = new ArrayList<>();
    public final List<Particle> particles = new ArrayList<>();
    public final List<PoppingCoin> poppingCoins = new ArrayList<>();
    private final Map<Integer, String> touchAssignments = new HashMap<>();

    private int frameCounter;
    private boolean victory;
    private int lastTimeBonus;

    // ── Geometría de la interfaz táctil ──
    private final RectF startButton = new RectF(WIDTH / 2f - 130, 352, WIDTH / 2f + 130, 404);
    private final RectF easyButton = new RectF(WIDTH / 2f - 150, 208, WIDTH / 2f - 10, 250);
    private final RectF hardButton = new RectF(WIDTH / 2f + 10, 208, WIDTH / 2f + 150, 250);
    private final RectF levelPrev = new RectF(WIDTH / 2f - 116, 274, WIDTH / 2f - 76, 314);
    private final RectF levelNext = new RectF(WIDTH / 2f + 76, 274, WIDTH / 2f + 116, 314);

    private final RectF pauseButton = new RectF(WIDTH - 54, 10, WIDTH - 14, 46);
    private final RectF pauseBarRect = new RectF(pauseButton);
    private final RectF leftButton = new RectF(24, 386, 104, 466);
    private final RectF rightButton = new RectF(112, 386, 192, 466);
    private final RectF jumpButton = new RectF(676, 372, 764, 460);
    private final RectF runButton = new RectF(772, 392, 836, 456);

    // Botones de los paneles modales (se dibujan centrados).
    private final RectF primaryButton = new RectF(WIDTH / 2f - 150, 0, WIDTH / 2f + 150, 0);
    private final RectF secondaryButton = new RectF(WIDTH / 2f - 150, 0, WIDTH / 2f + 150, 0);

    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint text = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path path = new Path();

    public Game(Context context) {
        this.context = context.getApplicationContext();
        this.prefs = this.context.getSharedPreferences("geane_aventura", Context.MODE_PRIVATE);
        this.highScore = prefs.getInt("high_score", 0);
        loadLevels();
    }

    private void loadLevels() {
        try (InputStream is = context.getAssets().open("levels.json");
             BufferedReader reader = new BufferedReader(new InputStreamReader(is))) {
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) sb.append(line);
            JSONObject root = new JSONObject(sb.toString());
            JSONObject levels = root.getJSONObject("levels");
            Iterator<String> it = levels.keys();
            while (it.hasNext()) {
                String key = it.next();
                levelData.put(key, levels.getJSONObject(key));
            }
        } catch (Exception e) {
            // Si los datos no cargan, el juego muestra el menú pero no podrá iniciar.
            Log.e(TAG, "Error cargando assets/levels.json", e);
            levelData.clear();
        }
    }

    private Level loadLevel(int number, String diff) {
        JSONObject o = levelData.get(diff + "-" + number);
        if (o == null) o = levelData.get("easy-1");
        return o == null ? null : new Level(o, number, diff);
    }

    // ───────────────────────────── ESTADOS ─────────────────────────────

    private void startGame() {
        if (levelData.isEmpty()) return;
        state = STATE_PLAYING;
        victory = false;
        score = 0;
        coins = 0;
        currentLevelIndex = startLevelIndex;
        startLevel(currentLevelIndex);
    }

    private void startLevel(int index) {
        currentLevelIndex = index;
        time = "hard".equals(difficulty) ? 300 : 400;
        timerTick = 0;
        cameraX = 0;
        floatingTexts.clear();
        particles.clear();
        poppingCoins.clear();
        touchAssignments.clear();
        keys.left = keys.right = keys.jump = keys.run = false;
        level = loadLevel(index, difficulty);
        player = new Player(60, 360);
        player.lives = 5;
    }

    public void onLevelCompleted() {
        state = STATE_LEVEL_CLEAR;
        lastTimeBonus = (int) Math.floor(time) * 50;
        addScore(lastTimeBonus);
        if (currentLevelIndex >= MAX_LEVELS) {
            state = STATE_VICTORY;
            victory = true;
        }
    }

    private void nextLevel() {
        if (currentLevelIndex < MAX_LEVELS) {
            currentLevelIndex++;
            startLevel(currentLevelIndex);
            state = STATE_PLAYING;
        }
    }

    private void gameOver() {
        state = STATE_GAME_OVER;
    }

    private void retryGame() {
        startGame();
    }

    private void returnToMenu() {
        state = STATE_MENU;
        keys.left = keys.right = keys.jump = keys.run = false;
        touchAssignments.clear();
    }

    private void togglePause() {
        if (STATE_PLAYING.equals(state)) {
            state = STATE_PAUSED;
        } else if (STATE_PAUSED.equals(state)) {
            state = STATE_PLAYING;
        }
    }

    public void onHostPause() {
        synchronized (stateLock) {
            if (STATE_PLAYING.equals(state)) state = STATE_PAUSED;
        }
    }

    public void onHostResume() {
        // El jugador decide cuándo reanudar desde el panel de pausa.
    }

    public boolean onBackPressed() {
        synchronized (stateLock) {
            if (STATE_PLAYING.equals(state)) {
                state = STATE_PAUSED;
                return true;
            }
            if (STATE_PAUSED.equals(state) || STATE_LEVEL_CLEAR.equals(state)
                    || STATE_GAME_OVER.equals(state) || STATE_VICTORY.equals(state)) {
                returnToMenu();
                return true;
            }
            return false;
        }
    }

    // ───────────────────────────── PUNTUACIÓN ─────────────────────────────

    public void addScore(int pts) {
        score += pts;
        if (score > highScore) {
            highScore = score;
            prefs.edit().putInt("high_score", highScore).apply();
        }
    }

    public void addCoin() {
        coins++;
        if (coins >= 100) {
            coins = 0;
            if (player != null) {
                player.lives++;
                floatingTexts.add(new FloatingText("¡1UP!", player.x, player.y - 25, 0xFF4CAF50));
            }
        }
    }

    public void spawnBrickDebris(float x, float y) {
        int[] colors = {0xFFB7410E, 0xFF8D5524, 0xFFFF7043, 0xFF4A1505};
        for (int i = 0; i < 6; i++) {
            float vx = (float) (Math.random() - 0.5) * 6;
            float vy = -3 - (float) Math.random() * 4;
            int col = colors[(int) (Math.random() * colors.length)];
            particles.add(new Particle(x, y, vx, vy, col, 6, 35));
        }
    }

    // ───────────────────────────── ACTUALIZACIÓN ─────────────────────────────

    public void update() {
        synchronized (stateLock) {
            updateLocked();
        }
    }

    private void updateLocked() {
        frameCounter++;
        if (!STATE_PLAYING.equals(state)) return;
        if (player == null || level == null) return;

        timerTick++;
        if (timerTick >= 60) {
            timerTick = 0;
            time--;
            if (time <= 0) player.die(this);
        }

        player.update(keys, level, this);

        Level.Checkpoint cp = level.updateCheckpoints(player.x + player.width / 2f);
        if (cp != null) {
            floatingTexts.add(new FloatingText("¡CHECKPOINT!", cp.x, level.groundY - 110, 0xFF69F0AE));
        }

        if (player.isDead && player.y > level.pixelHeight + 100) {
            gameOver();
            return;
        }

        for (int i = level.blocks.size() - 1; i >= 0; i--) {
            Block b = level.blocks.get(i);
            b.update();
            if (b.isDestroyed) level.blocks.remove(i);
        }

        for (Coin c : level.coins) {
            if (!c.collected) {
                c.update();
                if (collides(player.x, player.y, player.width, player.height, c.x, c.y, c.width, c.height)) {
                    c.collected = true;
                    addCoin();
                    addScore(100);
                    floatingTexts.add(new FloatingText("+100", c.x, c.y - 10, 0xFFFFD700));
                }
            }
        }

        for (Enemy enemy : level.enemies) {
            if (!enemy.isAlive) continue;
            enemy.update(level, player);
            if (!enemy.isStomped
                    && collides(player.x, player.y, player.width, player.height,
                    enemy.x, enemy.y, enemy.width, enemy.height)) {
                boolean isFalling = player.vy > 0;
                float feetY = player.y + player.height;
                float enemyTop = enemy.y;
                if (isFalling && feetY <= enemyTop + 16 && !"spiky".equals(enemy.type)) {
                    enemy.stomp(this);
                    player.vy = -9.5f;
                } else {
                    player.takeDamage(this);
                }
            }
        }

        for (float[] sp : level.spikes) {
            if (collides(player.x, player.y, player.width, player.height, sp[0], sp[1], sp[2], sp[3])) {
                player.takeDamage(this);
            }
        }

        if (level.flagPole != null && !player.reachedGoal) {
            float fx = level.flagPole[0];
            float fy = level.flagPole[1];
            if (player.x + player.width >= fx && player.x <= fx + 20) {
                if (player.y + player.height >= fy) {
                    player.reachedGoal = true;
                    player.vx = 0;
                    player.vy = 0;
                    player.x = fx - 8;
                    addScore(1000);
                    floatingTexts.add(new FloatingText("+1000 ¡META!", fx - 10, fy + 40, 0xFFFFEB3B));
                }
            }
        }

        for (int i = poppingCoins.size() - 1; i >= 0; i--) {
            PoppingCoin pc = poppingCoins.get(i);
            pc.update();
            if (pc.life <= 0) poppingCoins.remove(i);
        }
        for (int i = particles.size() - 1; i >= 0; i--) {
            Particle p = particles.get(i);
            p.update();
            if (p.life <= 0) particles.remove(i);
        }
        for (int i = floatingTexts.size() - 1; i >= 0; i--) {
            FloatingText ft = floatingTexts.get(i);
            ft.update();
            if (ft.life <= 0) floatingTexts.remove(i);
        }

        float targetCamX = player.x - WIDTH * 0.35f;
        cameraX += (targetCamX - cameraX) * 0.12f;
        if (cameraX < 0) cameraX = 0;
        float maxCam = level.pixelWidth - WIDTH;
        if (cameraX > maxCam) cameraX = Math.max(0, maxCam);
    }

    private static boolean collides(float ax, float ay, float aw, float ah,
                                    float bx, float by, float bw, float bh) {
        return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
    }

    // ───────────────────────────── DIBUJADO ─────────────────────────────

    public void render(Canvas c) {
        synchronized (stateLock) {
            renderLocked(c);
        }
    }

    private void renderLocked(Canvas c) {
        if (STATE_MENU.equals(state)) {
            drawMenu(c);
            return;
        }

        if (level != null) {
            level.drawBackground(c, cameraX);

            int save = c.save();
            c.translate(-(float) Math.floor(cameraX), 0);
            level.drawWorld(c, cameraX);

            for (Block b : level.blocks) {
                if (!b.visible) continue;
                if ("question".equals(b.type)) {
                    SpriteRenderer.drawQuestionBlock(c, b.x, b.y, b.size, b.bumpOffset, b.isEmpty);
                } else if ("brick".equals(b.type)) {
                    SpriteRenderer.drawBrickBlock(c, b.x, b.y, b.size, b.bumpOffset);
                }
            }
            for (Coin coin : level.coins) {
                if (!coin.collected) {
                    SpriteRenderer.drawCoin(c, coin.x, coin.y, coin.width, coin.height, coin.frame);
                }
            }
            for (Enemy e : level.enemies) e.draw(c);
            for (PoppingCoin pc : poppingCoins) {
                if (pc.life > 0) SpriteRenderer.drawCoin(c, pc.x, pc.y, 20, 20, pc.frame);
            }
            for (Particle p : particles) {
                paint.setColor(p.color);
                paint.setAlpha((int) (255f * p.life / p.maxLife));
                c.drawRect(p.x, p.y, p.x + p.size, p.y + p.size, paint);
                paint.setAlpha(255);
            }
            if (player != null) player.draw(c);
            for (FloatingText ft : floatingTexts) {
                SpriteRenderer.drawFloatingText(c, ft.text, ft.x, ft.y,
                        Math.max(0, ft.life / (float) ft.maxLife), ft.color);
            }
            c.restoreToCount(save);
        }

        drawHud(c);
        if (STATE_PLAYING.equals(state)) drawControls(c);
        if (STATE_PAUSED.equals(state)) drawPause(c);
        else if (STATE_LEVEL_CLEAR.equals(state)) drawLevelClear(c);
        else if (STATE_GAME_OVER.equals(state)) drawGameOver(c);
        else if (STATE_VICTORY.equals(state)) drawVictory(c);
    }

    // ── Menú principal ──

    private void drawMenu(Canvas c) {
        paint.setShader(menuGradient);
        c.drawRect(0, 0, WIDTH, HEIGHT, paint);
        paint.setShader(null);

        paint.setColor(0xFFFFF176);
        c.drawCircle(WIDTH - 120, 88, 40, paint);

        SpriteRenderer.drawCloud(c, 80, 90, 100, paint);
        SpriteRenderer.drawCloud(c, 560, 60, 80, paint);
        SpriteRenderer.drawHill(c, 120, 300, 120, 0xFF2E7D32, paint);
        SpriteRenderer.drawHill(c, 720, 310, 150, 0xFF2E7D32, paint);
        SpriteRenderer.drawHill(c, 430, 330, 90, 0xFF388E3C, paint);
        paint.setColor(0xFF4CAF50);
        c.drawRect(0, 420, WIDTH, HEIGHT, paint);
        paint.setColor(0xFF8D5524);
        c.drawRect(0, 442, WIDTH, HEIGHT, paint);

        text.setTypeface(monoBold);
        text.setTextAlign(Paint.Align.CENTER);
        text.setTextSize(52);
        text.setStyle(Paint.Style.STROKE);
        text.setStrokeWidth(8);
        text.setColor(0xFF1A237E);
        c.drawText("GEANE", WIDTH / 2f, 112, text);
        c.drawText("AVENTURA", WIDTH / 2f, 164, text);
        text.setStyle(Paint.Style.FILL);
        text.setColor(0xFFFFD54F);
        c.drawText("GEANE", WIDTH / 2f, 112, text);
        text.setColor(0xFFFF7043);
        c.drawText("AVENTURA", WIDTH / 2f, 164, text);

        text.setTextSize(12);
        text.setColor(0xCCFFFFFF);
        c.drawText("PLATAFORMAS RETRO · 60 NIVELES · 2 DIFICULTADES", WIDTH / 2f, 190, text);

        drawButton(c, easyButton, "FÁCIL", "easy".equals(difficulty));
        drawButton(c, hardButton, "DIFÍCIL", "hard".equals(difficulty));

        text.setTextSize(13);
        text.setColor(0xFFFFFFFF);
        c.drawText("NIVEL", WIDTH / 2f, 268, text);
        drawSmallButton(c, levelPrev, "◀");
        drawSmallButton(c, levelNext, "▶");
        text.setTextSize(24);
        text.setColor(0xFFFFD54F);
        c.drawText(String.format("%02d", startLevelIndex), WIDTH / 2f, 304, text);
        String lname = "";
        JSONObject o = levelData.get(difficulty + "-" + startLevelIndex);
        if (o != null) {
            lname = o.optString("name", "");
            int idx = lname.indexOf(':');
            if (idx >= 0) lname = lname.substring(idx + 1).trim();
        }
        text.setTextSize(11);
        text.setColor(0xCCFFFFFF);
        c.drawText(lname, WIDTH / 2f, 330, text);

        drawButton(c, startButton, "JUGAR", true);

        text.setTextSize(11);
        text.setColor(0xAAFFFFFF);
        c.drawText("RÉCORD: " + String.format("%06d", highScore), WIDTH / 2f, 440, text);
        text.setTextSize(10);
        c.drawText("Toca JUGAR · Juega en horizontal", WIDTH / 2f, 462, text);
    }

    private void drawButton(Canvas c, RectF r, String label, boolean selected) {
        paint.setColor(selected ? 0xFFFFC107 : 0xAA263238);
        buttonDrawRect.set(r);
        c.drawRoundRect(buttonDrawRect, 12, 12, paint);
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeWidth(3);
        paint.setColor(selected ? 0xFFFFF8E1 : 0xFF90A4AE);
        c.drawRoundRect(buttonDrawRect, 12, 12, paint);
        paint.setStyle(Paint.Style.FILL);
        text.setTextSize(20);
        text.setColor(selected ? 0xFF3E2723 : 0xFFECEFF1);
        c.drawText(label, r.centerX(), r.centerY() + 7, text);
    }

    private void drawSmallButton(Canvas c, RectF r, String label) {
        paint.setColor(0xAA263238);
        c.drawRoundRect(r, 8, 8, paint);
        text.setTextSize(16);
        text.setColor(0xFFFFFFFF);
        c.drawText(label, r.centerX(), r.centerY() + 6, text);
    }

    // ── HUD ──

    private void drawHud(Canvas c) {
        paint.setColor(0x99000000);
        c.drawRoundRect(hudBarRect, 10, 10, paint);
        paint.setColor(0x33FFFFFF);
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeWidth(1);
        c.drawRoundRect(hudBarRect, 10, 10, paint);
        paint.setStyle(Paint.Style.FILL);

        text.setTextSize(12);
        text.setTextAlign(Paint.Align.LEFT);
        text.setColor(0xFFFFD54F);
        c.drawText("PUNTOS " + String.format("%06d", score), 22, 30, text);
        text.setColor(0xFFFFC107);
        c.drawText("MONEDAS " + String.format("%02d", coins), 180, 30, text);
        text.setColor(0xFF90CAF9);
        c.drawText("NIV. " + currentLevelIndex, 330, 30, text);
        text.setColor(0xFFFFFFFF);
        c.drawText("TIEMPO " + (int) Math.ceil(time), 420, 30, text);
        text.setColor(0xFFFF5252);
        c.drawText("VIDAS " + (player != null ? player.lives : 0), 550, 30, text);
        text.setColor("hard".equals(difficulty) ? 0xFFFF8A80 : 0xFF69F0AE);
        c.drawText("hard".equals(difficulty) ? "DIFÍCIL" : "FÁCIL", 660, 30, text);

        paint.setColor(0xFFFFC107);
        c.drawRoundRect(pauseBarRect, 8, 8, paint);
        paint.setColor(0xFF3E2723);
        c.drawRect(pauseBarRect.left + 9, pauseBarRect.top + 8, pauseBarRect.left + 14, pauseBarRect.bottom - 8, paint);
        c.drawRect(pauseBarRect.right - 14, pauseBarRect.top + 8, pauseBarRect.right - 9, pauseBarRect.bottom - 8, paint);

        text.setTextAlign(Paint.Align.CENTER);
    }

    // ── Controles táctiles ──

    private void drawControls(Canvas c) {
        drawControl(c, leftButton, "◀", keys.left);
        drawControl(c, rightButton, "▶", keys.right);
        drawCircleControl(c, jumpButton, "A", "SALTAR", keys.jump);
        drawCircleControl(c, runButton, "B", "CORRER", keys.run);
    }

    private void drawControl(Canvas c, RectF r, String label, boolean pressed) {
        paint.setColor(pressed ? 0x99FFC107 : 0x66000000);
        c.drawRoundRect(r, 18, 18, paint);
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeWidth(3);
        paint.setColor(pressed ? 0xFFFFF8E1 : 0x99FFFFFF);
        c.drawRoundRect(r, 18, 18, paint);
        paint.setStyle(Paint.Style.FILL);
        text.setTextSize(30);
        text.setColor(pressed ? 0xFF3E2723 : 0xFFFFFFFF);
        c.drawText(label, r.centerX(), r.centerY() + 11, text);
    }

    private void drawCircleControl(Canvas c, RectF r, String label, String sub, boolean pressed) {
        float cx = r.centerX(), cy = r.centerY();
        float radius = Math.min(r.width(), r.height()) / 2f;
        paint.setColor(pressed ? 0x99FFC107 : 0x66000000);
        c.drawCircle(cx, cy, radius, paint);
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeWidth(3);
        paint.setColor(pressed ? 0xFFFFF8E1 : 0x99FFFFFF);
        c.drawCircle(cx, cy, radius, paint);
        paint.setStyle(Paint.Style.FILL);
        text.setTextSize(24);
        text.setColor(pressed ? 0xFF3E2723 : 0xFFFFFFFF);
        c.drawText(label, cx, cy + 2, text);
        text.setTextSize(8);
        c.drawText(sub, cx, cy + 15, text);
    }

    // ── Paneles modales ──

    private void drawOverlay(Canvas c) {
        paint.setColor(0xCC000000);
        c.drawRect(0, 0, WIDTH, HEIGHT, paint);
    }

    private void drawPanel(Canvas c, float top, float bottom) {
        paint.setColor(0xF21A237E);
        panelRect.set(WIDTH / 2f - 240, top, WIDTH / 2f + 240, bottom);
        c.drawRoundRect(panelRect, 18, 18, paint);
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeWidth(3);
        paint.setColor(0xFFFFD54F);
        c.drawRoundRect(panelRect, 18, 18, paint);
        paint.setStyle(Paint.Style.FILL);
    }

    private void drawPause(Canvas c) {
        drawOverlay(c);
        drawPanel(c, 92, 388);
        text.setTextAlign(Paint.Align.CENTER);
        text.setTextSize(34);
        text.setColor(0xFFFFD54F);
        c.drawText("PAUSA", WIDTH / 2f, 150, text);
        text.setTextSize(12);
        text.setColor(0xFFFFFFFF);
        c.drawText("Geane te espera. ¿Continuamos?", WIDTH / 2f, 180, text);

        primaryButton.set(WIDTH / 2f - 150, 210, WIDTH / 2f + 150, 258);
        secondaryButton.set(WIDTH / 2f - 150, 272, WIDTH / 2f + 150, 320);
        RectF menuBtn = new RectF(WIDTH / 2f - 150, 334, WIDTH / 2f + 150, 374);
        drawButton(c, primaryButton, "REANUDAR", true);
        drawButton(c, secondaryButton, "REINICIAR NIVEL", false);
        drawButton(c, menuBtn, "MENÚ PRINCIPAL", false);
        pauseMenuButton.set(menuBtn);
    }

    private final RectF pauseMenuButton = new RectF();

    private void drawLevelClear(Canvas c) {
        drawOverlay(c);
        drawPanel(c, 110, 370);
        text.setTextAlign(Paint.Align.CENTER);
        text.setTextSize(30);
        text.setColor(0xFF69F0AE);
        c.drawText("¡NIVEL " + currentLevelIndex + " SUPERADO!", WIDTH / 2f, 168, text);
        text.setTextSize(14);
        text.setColor(0xFFFFD54F);
        c.drawText("Bonus de tiempo: +" + lastTimeBonus + " PTS", WIDTH / 2f, 206, text);
        text.setColor(0xFFFFFFFF);
        c.drawText("Puntaje: " + score + "   ·   Monedas: " + coins, WIDTH / 2f, 236, text);

        primaryButton.set(WIDTH / 2f - 150, 270, WIDTH / 2f + 150, 320);
        drawButton(c, primaryButton, "SIGUIENTE NIVEL", true);
    }

    private void drawGameOver(Canvas c) {
        drawOverlay(c);
        drawPanel(c, 100, 380);
        text.setTextAlign(Paint.Align.CENTER);
        text.setTextSize(42);
        text.setColor(0xFFFF5252);
        c.drawText("GAME OVER", WIDTH / 2f, 165, text);
        text.setTextSize(14);
        text.setColor(0xFFFFFFFF);
        c.drawText("Puntaje: " + score, WIDTH / 2f, 200, text);
        text.setColor(0xFFFFD54F);
        c.drawText("Récord: " + highScore, WIDTH / 2f, 224, text);

        primaryButton.set(WIDTH / 2f - 150, 254, WIDTH / 2f + 150, 302);
        secondaryButton.set(WIDTH / 2f - 150, 316, WIDTH / 2f + 150, 364);
        drawButton(c, primaryButton, "REINTENTAR", true);
        drawButton(c, secondaryButton, "MENÚ PRINCIPAL", false);
    }

    private void drawVictory(Canvas c) {
        drawOverlay(c);
        drawPanel(c, 90, 390);
        text.setTextAlign(Paint.Align.CENTER);
        text.setTextSize(36);
        text.setColor(0xFFFFD54F);
        c.drawText("¡VICTORIA!", WIDTH / 2f, 150, text);
        text.setTextSize(13);
        text.setColor(0xFFFFFFFF);
        c.drawText("Completaste los " + MAX_LEVELS + " niveles", WIDTH / 2f, 184, text);
        text.setColor(0xFF69F0AE);
        c.drawText("Puntaje final: " + score, WIDTH / 2f, 214, text);
        text.setColor(0xFFFFC107);
        c.drawText("Récord: " + highScore, WIDTH / 2f, 240, text);

        primaryButton.set(WIDTH / 2f - 150, 280, WIDTH / 2f + 150, 330);
        drawButton(c, primaryButton, "VOLVER AL MENÚ", true);
    }

    // ───────────────────────────── ENTRADA TÁCTIL ─────────────────────────────

    public void handleTouch(MotionEvent e, float scale, float offsetX, float offsetY) {
        if (scale <= 0f) return;
        synchronized (stateLock) {
            handleTouchLocked(e, scale, offsetX, offsetY);
        }
    }

    private void handleTouchLocked(MotionEvent e, float scale, float offsetX, float offsetY) {
        int action = e.getActionMasked();
        int index = e.getActionIndex();
        int id = e.getPointerId(index);
        float x = (e.getX(index) - offsetX) / scale;
        float y = (e.getY(index) - offsetY) / scale;

        switch (action) {
            case MotionEvent.ACTION_DOWN:
            case MotionEvent.ACTION_POINTER_DOWN:
                press(id, x, y);
                break;
            case MotionEvent.ACTION_MOVE:
                for (int i = 0; i < e.getPointerCount(); i++) {
                    int pid = e.getPointerId(i);
                    float px = (e.getX(i) - offsetX) / scale;
                    float py = (e.getY(i) - offsetY) / scale;
                    move(pid, px, py);
                }
                break;
            case MotionEvent.ACTION_UP:
            case MotionEvent.ACTION_POINTER_UP:
                release(id);
                break;
            case MotionEvent.ACTION_CANCEL:
                releaseAll();
                break;
        }
    }

    private boolean hit(RectF r, float x, float y) {
        return r.contains(x, y);
    }

    private void press(int id, float x, float y) {
        if (STATE_MENU.equals(state)) {
            if (hit(startButton, x, y)) startGame();
            else if (hit(easyButton, x, y)) difficulty = "easy";
            else if (hit(hardButton, x, y)) difficulty = "hard";
            else if (hit(levelPrev, x, y)) startLevelIndex = Math.max(1, startLevelIndex - 1);
            else if (hit(levelNext, x, y)) startLevelIndex = Math.min(MAX_LEVELS, startLevelIndex + 1);
            return;
        }

        if (STATE_PLAYING.equals(state)) {
            if (hit(pauseButton, x, y)) {
                togglePause();
                return;
            }
            if (hit(leftButton, x, y)) {
                touchAssignments.put(id, "left");
            } else if (hit(rightButton, x, y)) {
                touchAssignments.put(id, "right");
            } else if (hit(jumpButton, x, y)) {
                touchAssignments.put(id, "jump");
                if (!keys.jump && player != null) player.jump();
            } else if (hit(runButton, x, y)) {
                touchAssignments.put(id, "run");
            }
            recomputeKeys();
            return;
        }

        if (STATE_PAUSED.equals(state)) {
            if (hit(primaryButton, x, y)) {
                togglePause();
            } else if (hit(secondaryButton, x, y)) {
                startLevel(currentLevelIndex);
                state = STATE_PLAYING;
            } else if (hit(pauseMenuButton, x, y)) {
                returnToMenu();
            }
            return;
        }

        if (STATE_LEVEL_CLEAR.equals(state)) {
            if (hit(primaryButton, x, y)) nextLevel();
            return;
        }

        if (STATE_GAME_OVER.equals(state)) {
            if (hit(primaryButton, x, y)) retryGame();
            else if (hit(secondaryButton, x, y)) returnToMenu();
            return;
        }

        if (STATE_VICTORY.equals(state)) {
            if (hit(primaryButton, x, y)) returnToMenu();
        }
    }

    private void move(int id, float x, float y) {
        String assigned = touchAssignments.get(id);
        if (assigned == null) return;
        if ("left".equals(assigned) || "right".equals(assigned)) {
            if (hit(leftButton, x, y)) touchAssignments.put(id, "left");
            else if (hit(rightButton, x, y)) touchAssignments.put(id, "right");
            recomputeKeys();
        }
    }

    private void release(int id) {
        String assigned = touchAssignments.remove(id);
        if (assigned == null) return;
        if ("jump".equals(assigned) && player != null) player.cutJump();
        recomputeKeys();
    }

    private void releaseAll() {
        boolean hadJump = touchAssignments.containsValue("jump");
        touchAssignments.clear();
        if (hadJump && player != null) player.cutJump();
        recomputeKeys();
    }

    private void recomputeKeys() {
        keys.left = touchAssignments.containsValue("left");
        keys.right = touchAssignments.containsValue("right");
        keys.run = touchAssignments.containsValue("run");
        keys.jump = touchAssignments.containsValue("jump");
    }
}
