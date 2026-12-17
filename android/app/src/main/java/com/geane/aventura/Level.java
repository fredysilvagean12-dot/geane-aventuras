package com.geane.aventura;

import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Shader;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * Nivel del juego. Los datos (tiles, monedas, enemigos, tuberías...) se cargan
 * desde assets/levels.json, extraído de los 60 niveles originales del juego web.
 */
public class Level {

    public static final int TILE = 32;

    public int number;
    public String difficulty;
    public String name;
    public int theme;
    public int bgColor;
    public float pixelWidth = 3200;
    public float pixelHeight = 480;
    public float groundY = 416;

    public final List<Tile> tiles = new ArrayList<>();
    public final List<Block> blocks = new ArrayList<>();
    public final List<Coin> coins = new ArrayList<>();
    public final List<Enemy> enemies = new ArrayList<>();
    public final List<Pipe> pipes = new ArrayList<>();
    public final List<float[]> spikes = new ArrayList<>();
    public final List<Checkpoint> checkpoints = new ArrayList<>();
    public final List<float[]> clouds = new ArrayList<>();
    public final List<float[]> hills = new ArrayList<>();

    public float[] flagPole; // x, y, height
    public float[] castle;   // x, y, w, h
    public float flagProgress;
    public Checkpoint lastCheckpoint;

    private boolean[][] solidGrid;
    private int gridCols, gridRows;

    public static class Tile {
        public final float x, y, w, h;
        public final String type;
        public Tile(float x, float y, float w, float h, String type) {
            this.x = x; this.y = y; this.w = w; this.h = h; this.type = type;
        }
    }

    public static class Pipe {
        public final float x, y, w, h;
        public final boolean hasPiranha;
        public float piranhaTimer;
        public Pipe(float x, float y, float w, float h, boolean hasPiranha) {
            this.x = x; this.y = y; this.w = w; this.h = h; this.hasPiranha = hasPiranha;
        }
    }

    public static class Checkpoint {
        public final float x;
        public boolean triggered;
        public Checkpoint(float x) { this.x = x; }
    }

    public Level(JSONObject o, int number, String difficulty) {
        this.number = number;
        this.difficulty = difficulty;
        this.name = o.optString("name", "Nivel " + number);
        this.theme = o.optInt("theme", 1);
        this.bgColor = Color.parseColor(o.optString("bgColor", "#5c94fc"));
        this.pixelWidth = (float) o.optDouble("pixelWidth", 3200);
        this.pixelHeight = (float) o.optDouble("pixelHeight", 480);
        this.groundY = (float) o.optDouble("groundY", 416);

        readTiles(o.optJSONArray("tiles"));
        readBlocks(o.optJSONArray("blocks"));
        readCoins(o.optJSONArray("coins"));
        readEnemies(o.optJSONArray("enemies"));
        readPipes(o.optJSONArray("pipes"));
        readSpikes(o.optJSONArray("spikes"));
        readCheckpoints(o.optJSONArray("checkpoints"));
        readDecor(o.optJSONArray("clouds"), clouds);
        readDecor(o.optJSONArray("hills"), hills);

        JSONArray fp = o.optJSONArray("flagPole");
        if (fp != null && fp.length() >= 3) {
            flagPole = new float[]{(float) fp.optDouble(0), (float) fp.optDouble(1), (float) fp.optDouble(2)};
        }
        JSONArray ca = o.optJSONArray("castle");
        if (ca != null && ca.length() >= 4) {
            castle = new float[]{(float) ca.optDouble(0), (float) ca.optDouble(1),
                    (float) ca.optDouble(2), (float) ca.optDouble(3)};
        }

        buildSolidGrid();
    }

    private static float f(JSONArray a, int i) {
        return (float) a.optDouble(i);
    }

    private void readTiles(JSONArray a) {
        if (a == null) return;
        for (int i = 0; i < a.length(); i++) {
            JSONArray t = a.optJSONArray(i);
            if (t == null || t.length() < 5) continue;
            tiles.add(new Tile(f(t, 0), f(t, 1), f(t, 2), f(t, 3), t.optString(4, "ground")));
        }
    }

    private void readBlocks(JSONArray a) {
        if (a == null) return;
        for (int i = 0; i < a.length(); i++) {
            JSONArray b = a.optJSONArray(i);
            if (b == null || b.length() < 5) continue;
            blocks.add(new Block(f(b, 0), f(b, 1), f(b, 2), b.optString(3, "question"), b.optString(4, "coin")));
        }
    }

    private void readCoins(JSONArray a) {
        if (a == null) return;
        for (int i = 0; i < a.length(); i++) {
            JSONArray c = a.optJSONArray(i);
            if (c == null || c.length() < 4) continue;
            coins.add(new Coin(f(c, 0), f(c, 1), f(c, 2), f(c, 3)));
        }
    }

    private void readEnemies(JSONArray a) {
        if (a == null) return;
        for (int i = 0; i < a.length(); i++) {
            JSONArray e = a.optJSONArray(i);
            if (e == null || e.length() < 8) continue;
            enemies.add(new Enemy(f(e, 0), f(e, 1), f(e, 2), f(e, 3), e.optString(4, "goomba"),
                    f(e, 5), e.optInt(6, 0) == 1, f(e, 7)));
        }
    }

    private void readPipes(JSONArray a) {
        if (a == null) return;
        for (int i = 0; i < a.length(); i++) {
            JSONArray p = a.optJSONArray(i);
            if (p == null || p.length() < 5) continue;
            pipes.add(new Pipe(f(p, 0), f(p, 1), f(p, 2), f(p, 3), p.optInt(4, 0) == 1));
        }
    }

    private void readSpikes(JSONArray a) {
        if (a == null) return;
        for (int i = 0; i < a.length(); i++) {
            JSONArray s = a.optJSONArray(i);
            if (s == null || s.length() < 4) continue;
            spikes.add(new float[]{f(s, 0), f(s, 1), f(s, 2), f(s, 3)});
        }
    }

    private void readCheckpoints(JSONArray a) {
        if (a == null) return;
        for (int i = 0; i < a.length(); i++) {
            checkpoints.add(new Checkpoint((float) a.optDouble(i)));
        }
    }

    private void readDecor(JSONArray a, List<float[]> out) {
        if (a == null) return;
        for (int i = 0; i < a.length(); i++) {
            JSONArray d = a.optJSONArray(i);
            if (d == null) continue;
            float[] v = new float[d.length()];
            for (int j = 0; j < d.length(); j++) v[j] = (float) d.optDouble(j);
            out.add(v);
        }
    }

    private void buildSolidGrid() {
        gridCols = (int) Math.ceil(pixelWidth / TILE) + 2;
        gridRows = (int) Math.ceil(pixelHeight / TILE) + 2;
        solidGrid = new boolean[gridRows][gridCols];
        for (Tile t : tiles) {
            int c0 = Math.max(0, (int) Math.floor(t.x / TILE));
            int c1 = Math.min(gridCols - 1, (int) Math.floor((t.x + t.w - 1) / TILE));
            int r0 = Math.max(0, (int) Math.floor(t.y / TILE));
            int r1 = Math.min(gridRows - 1, (int) Math.floor((t.y + t.h - 1) / TILE));
            for (int r = r0; r <= r1; r++) {
                for (int c = c0; c <= c1; c++) solidGrid[r][c] = true;
            }
        }
    }

    public boolean isSolid(float x, float y) {
        if (x < 0 || y < 0) return false;
        int cx = (int) Math.floor(x / TILE);
        int cy = (int) Math.floor(y / TILE);
        if (cx < gridCols && cy < gridRows && solidGrid[cy][cx]) return true;
        for (Block b : blocks) {
            if (b.visible && !b.isDestroyed
                    && x >= b.x && x < b.x + b.width
                    && y >= b.y && y < b.y + b.height) return true;
        }
        return false;
    }

    public Block getBlockAt(float x, float y) {
        for (Block b : blocks) {
            if (b.visible && !b.isDestroyed
                    && x >= b.x && x < b.x + b.width
                    && y >= b.y && y < b.y + b.height) return b;
        }
        return null;
    }

    public float[] getSafeRespawn(float x) {
        float sx = lastCheckpoint != null ? lastCheckpoint.x : Math.max(100, x - 300);
        for (int attempt = 0; attempt < 20; attempt++) {
            for (Tile t : tiles) {
                if (sx >= t.x && sx < t.x + t.w && t.y >= groundY - 32 && t.y <= groundY + 32) {
                    return new float[]{sx, groundY - 48};
                }
            }
            sx -= 50;
            if (sx < 100) sx = 100;
        }
        return new float[]{100, groundY - 48};
    }

    public Checkpoint updateCheckpoints(float playerX) {
        Checkpoint newly = null;
        for (Checkpoint cp : checkpoints) {
            if (!cp.triggered && playerX >= cp.x) {
                cp.triggered = true;
                newly = cp;
            }
        }
        if (newly != null) lastCheckpoint = newly;
        return newly;
    }

    // ───────────────────────── RENDERIZADO DEL ESCENARIO ─────────────────────────

    public void drawBackground(Canvas c, float cameraX) {
        Paint p = new Paint();
        int bottom = darken(bgColor, 0.72f);
        p.setShader(new LinearGradient(0, 0, 0, Game.HEIGHT, bgColor, bottom, Shader.TileMode.CLAMP));
        c.drawRect(0, 0, Game.WIDTH, Game.HEIGHT, p);
        p.setShader(null);

        switch (theme) {
            case 2: drawCavern(c, cameraX, p); break;
            case 3: drawVolcano(c, cameraX, p); break;
            case 4: drawDesert(c, cameraX, p); break;
            case 5: drawSnow(c, cameraX, p); break;
            case 6: drawNight(c, cameraX, p); break;
            default: drawPrairie(c, cameraX, p); break;
        }
    }

    private static int darken(int color, float factor) {
        return Color.rgb((int) (Color.red(color) * factor),
                (int) (Color.green(color) * factor),
                (int) (Color.blue(color) * factor));
    }

    private static int lighten(int color, float factor) {
        return Color.rgb(
                Math.min(255, (int) (Color.red(color) * factor)),
                Math.min(255, (int) (Color.green(color) * factor)),
                Math.min(255, (int) (Color.blue(color) * factor)));
    }

    private float wrapX(float x, float parallax, float cameraX, float span) {
        float px = x - cameraX * parallax;
        while (px < -200) px += span;
        while (px > Game.WIDTH + 200) px -= span;
        return px;
    }

    private void drawPrairie(Canvas c, float cameraX, Paint p) {
        p.setColor(0xFFFFF176);
        c.drawCircle(Game.WIDTH - 110, 85, 42, p);
        p.setColor(0x22000000);
        c.drawCircle(Game.WIDTH - 110, 85, 58, p);

        p.setColor(0xFFFFFFFF);
        for (float[] cl : clouds) {
            float x = wrapX(cl[0], 0.28f, cameraX, pixelWidth);
            SpriteRenderer.drawCloud(c, x, cl[1], cl.length > 2 ? cl[2] : 90, p);
        }
        for (float[] h : hills) {
            float x = wrapX(h[0], 0.45f, cameraX, pixelWidth);
            SpriteRenderer.drawHill(c, x, h[1], h[2], 0xFF3E9B4F, p);
        }
    }

    private void drawCavern(Canvas c, float cameraX, Paint p) {
        p.setColor(0xFF16224A);
        for (int i = 0; i < 12; i++) {
            float x = wrapX(i * 260f, 0.35f, cameraX, pixelWidth);
            float h = 60 + (i % 4) * 30;
            c.drawRect(x, 0, x + 40, h, p);
            c.drawRect(x + 18, h, x + 30, h + 40, p);
        }
        p.setColor(0xFF2E6FA8);
        for (int i = 0; i < 16; i++) {
            float x = wrapX(i * 190f + 60, 0.55f, cameraX, pixelWidth);
            float y = 90 + (i * 37) % 260;
            c.drawCircle(x, y, 4 + (i % 3), p);
        }
        p.setColor(0x2233CCFF);
        for (int i = 0; i < 8; i++) {
            float x = wrapX(i * 380f, 0.2f, cameraX, pixelWidth);
            c.drawCircle(x, 140, 20, p);
        }
    }

    private void drawVolcano(Canvas c, float cameraX, Paint p) {
        p.setColor(0x88330000);
        c.drawRect(0, Game.HEIGHT - 120, Game.WIDTH, Game.HEIGHT, p);
        p.setColor(0xAAFF5722);
        for (int i = 0; i < 14; i++) {
            float x = wrapX(i * 210f, 0.4f, cameraX, pixelWidth);
            c.drawCircle(x, Game.HEIGHT - 40 - (i % 3) * 18, 8 + (i % 4) * 4, p);
        }
        p.setColor(0x66FFC107);
        for (int i = 0; i < 20; i++) {
            float x = wrapX(i * 140f + (i * 53) % 90, 0.65f, cameraX, pixelWidth);
            float y = 120 + (i * 61) % 240;
            c.drawCircle(x, y, 2 + (i % 3), p);
        }
        p.setColor(0xFF2A0A0A);
        for (int i = 0; i < 6; i++) {
            float x = wrapX(i * 560f, 0.3f, cameraX, pixelWidth);
            c.drawRect(x, Game.HEIGHT - 170, x + 120, Game.HEIGHT, p);
        }
    }

    private void drawDesert(Canvas c, float cameraX, Paint p) {
        p.setColor(0xFFFFD54F);
        c.drawCircle(140, 90, 46, p);
        for (float[] h : hills) {
            float x = wrapX(h[0], 0.4f, cameraX, pixelWidth);
            p.setColor(0xFFE0B860);
            c.drawCircle(x, h[1] + 40, h[2], p);
        }
        p.setColor(0x33FFFFFF);
        for (int i = 0; i < 8; i++) {
            float x = wrapX(i * 330f, 0.6f, cameraX, pixelWidth);
            c.drawCircle(x, 300, 60, p);
        }
    }

    private void drawSnow(Canvas c, float cameraX, Paint p) {
        p.setColor(0xFF90A4AE);
        for (float[] h : hills) {
            float x = wrapX(h[0], 0.35f, cameraX, pixelWidth);
            c.drawPath(SpriteRenderer.mountain(x, h[1] + 60, h[2] * 1.6f, 170), p);
        }
        p.setColor(0xCCFFFFFF);
        for (int i = 0; i < 45; i++) {
            float x = wrapX(i * 83f + (i * 41) % 60, 0.7f, cameraX, pixelWidth);
            float y = (i * 47) % 420;
            c.drawCircle(x, y, 1.5f + (i % 3), p);
        }
    }

    private void drawNight(Canvas c, float cameraX, Paint p) {
        p.setColor(0xFFFFF8E1);
        c.drawCircle(Game.WIDTH - 100, 80, 34, p);
        p.setColor(bgColor);
        c.drawCircle(Game.WIDTH - 88, 70, 30, p);
        for (int i = 0; i < 60; i++) {
            float x = wrapX((i * 97f) % pixelWidth, 0.15f, cameraX, pixelWidth);
            float y = (i * 53) % 330;
            p.setColor((i % 3 == 0) ? 0xFFFFF59D : 0xCCFFFFFF);
            c.drawCircle(x, y, 1 + (i % 2), p);
        }
        for (float[] h : hills) {
            float x = wrapX(h[0], 0.45f, cameraX, pixelWidth);
            SpriteRenderer.drawHill(c, x, h[1], h[2], 0xFF1B2340, p);
        }
    }

    public void drawWorld(Canvas c, float cameraX) {
        // Tiles del terreno
        for (Tile t : tiles) {
            if (t.x + t.w < cameraX - 64 || t.x > cameraX + Game.WIDTH + 64) continue;
            if ("pipe".equals(t.type)) continue;
            if ("brick".equals(t.type)) {
                SpriteRenderer.drawBrickTile(c, t.x, t.y, t.w, t.h);
            } else {
                boolean top = !isSolid(t.x + t.w / 2f, t.y - 2);
                SpriteRenderer.drawGroundTile(c, t.x, t.y, t.w, t.h, theme, top);
            }
        }

        for (Pipe pipe : pipes) {
            if (pipe.x + pipe.w < cameraX - 64 || pipe.x > cameraX + Game.WIDTH + 64) continue;
            SpriteRenderer.drawPipe(c, pipe.x, pipe.y, pipe.w, pipe.h);
        }

        for (float[] s : spikes) {
            if (s[0] + s[2] < cameraX - 64 || s[0] > cameraX + Game.WIDTH + 64) continue;
            SpriteRenderer.drawSpikes(c, s[0], s[1], s[2], s[3]);
        }

        // Checkpoints: bandera amarilla pendiente, verde cuando se activa.
        Paint cpPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        for (Checkpoint cp : checkpoints) {
            if (cp.x + 30 < cameraX || cp.x > cameraX + Game.WIDTH) continue;
            float topY = groundY - 90;
            cpPaint.setColor(cp.triggered ? 0xFF69F0AE : 0xFFFFD54F);
            cpPaint.setStrokeWidth(3);
            cpPaint.setStyle(Paint.Style.STROKE);
            c.drawLine(cp.x, topY, cp.x, groundY, cpPaint);
            cpPaint.setStyle(Paint.Style.FILL);
            cpPaint.setColor(cp.triggered ? 0xFF00C853 : 0xFFFFD54F);
            android.graphics.Path flag = new android.graphics.Path();
            flag.moveTo(cp.x, topY);
            flag.lineTo(cp.x + 26, topY + 8);
            flag.lineTo(cp.x, topY + 16);
            flag.close();
            c.drawPath(flag, cpPaint);
        }

        if (flagPole != null) {
            SpriteRenderer.drawFlagPole(c, flagPole[0], flagPole[1], flagPole[2], flagProgress);
        }
        if (castle != null) {
            SpriteRenderer.drawCastle(c, castle[0], castle[1], castle[2], castle[3]);
        }
    }
}
