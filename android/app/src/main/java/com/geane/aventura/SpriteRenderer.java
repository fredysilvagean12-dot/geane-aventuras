package com.geane.aventura;

import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Typeface;

/**
 * Dibujo procedural de todos los sprites con Canvas.
 * Sin imágenes externas: el estilo pixel-art se construye con rectángulos,
 * círculos y trazos, igual que el motor web original.
 */
public final class SpriteRenderer {

    private static final Paint P = new Paint(Paint.ANTI_ALIAS_FLAG);
    private static final Paint T = new Paint(Paint.ANTI_ALIAS_FLAG);
    private static final RectF R = new RectF();
    private static final Path PATH = new Path();

    static {
        T.setTypeface(Typeface.create(Typeface.MONOSPACE, Typeface.BOLD));
        T.setTextAlign(Paint.Align.CENTER);
    }

    private SpriteRenderer() {}

    private static void fill(Canvas c, int color) {
        P.setStyle(Paint.Style.FILL);
        P.setColor(color);
        P.setStrokeWidth(0);
    }

    private static void stroke(Canvas c, int color, float w) {
        P.setStyle(Paint.Style.STROKE);
        P.setColor(color);
        P.setStrokeWidth(w);
    }

    private static int shade(int color, float f) {
        return Color.rgb(Math.min(255, (int) (Color.red(color) * f)),
                Math.min(255, (int) (Color.green(color) * f)),
                Math.min(255, (int) (Color.blue(color) * f)));
    }

    // ───────────────────────────── FONDOS ─────────────────────────────

    public static void drawCloud(Canvas c, float x, float y, float size, Paint ignored) {
        fill(c, 0xEEFFFFFF);
        float s = size / 90f;
        c.drawCircle(x, y, 22 * s, P);
        c.drawCircle(x + 26 * s, y - 8 * s, 28 * s, P);
        c.drawCircle(x + 58 * s, y, 20 * s, P);
        c.drawRect(x - 18 * s, y, x + 76 * s, y + 18 * s, P);
        fill(c, 0x22000000);
        c.drawRect(x - 10 * s, y + 14 * s, x + 70 * s, y + 18 * s, P);
    }

    public static void drawHill(Canvas c, float x, float y, float r, int color, Paint ignored) {
        fill(c, color);
        c.drawCircle(x, y + 60, r, P);
        fill(c, shade(color, 1.25f));
        c.drawCircle(x - r * 0.3f, y + 35, r * 0.35f, P);
    }

    public static Path mountain(float x, float y, float w, float h) {
        PATH.reset();
        PATH.moveTo(x - w / 2, y + h / 2);
        PATH.lineTo(x, y - h / 2);
        PATH.lineTo(x + w / 2, y + h / 2);
        PATH.close();
        return PATH;
    }

    // ───────────────────────────── TERRENO ─────────────────────────────

    public static void drawGroundTile(Canvas c, float x, float y, float w, float h, int theme, boolean top) {
        int base, topColor;
        switch (theme) {
            case 2: base = 0xFF37474F; topColor = 0xFF546E7A; break;
            case 3: base = 0xFF4E342E; topColor = 0xFF8D4E41; break;
            case 4: base = 0xFFC99A45; topColor = 0xFFE8C97A; break;
            case 5: base = 0xFFB0BEC5; topColor = 0xFFECEFF1; break;
            case 6: base = 0xFF283593; topColor = 0xFF5C6BC0; break;
            default: base = 0xFF8D5524; topColor = 0xFF4CAF50; break;
        }
        fill(c, base);
        c.drawRect(x, y, x + w, y + h, P);
        fill(c, shade(base, 0.78f));
        c.drawRect(x, y + h - 3, x + w, y + h, P);
        c.drawRect(x + w - 3, y, x + w, y + h, P);
        if (top) {
            fill(c, topColor);
            c.drawRect(x, y, x + w, y + 8, P);
            fill(c, shade(topColor, 1.2f));
            c.drawRect(x, y, x + w, y + 3, P);
        }
        // pequeñas motas de textura
        fill(c, shade(base, 0.9f));
        c.drawRect(x + 6, y + 14, x + 12, y + 18, P);
        c.drawRect(x + 20, y + 22, x + 26, y + 26, P);
    }

    public static void drawBrickTile(Canvas c, float x, float y, float w, float h) {
        fill(c, 0xFFB7410E);
        c.drawRect(x, y, x + w, y + h, P);
        fill(c, 0xFF7A2A08);
        for (int row = 0; row < h; row += 8) {
            c.drawRect(x, y + row, x + w, y + row + 2, P);
            int offset = ((row / 8) % 2 == 0) ? 0 : 8;
            for (int col = offset; col < w; col += 16) {
                c.drawRect(x + col, y + row, x + col + 2, y + row + 8, P);
            }
        }
        fill(c, 0x33FFAB91);
        c.drawRect(x + 2, y + 2, x + w - 2, y + 4, P);
    }

    public static void drawPipe(Canvas c, float x, float y, float w, float h) {
        fill(c, 0xFF1B5E20);
        c.drawRect(x, y + 14, x + w, y + h, P);
        fill(c, 0xFF2E7D32);
        c.drawRect(x + 4, y + 16, x + w - 4, y + h, P);
        fill(c, 0xFF66BB6A);
        c.drawRect(x + 8, y + 18, x + 16, y + h, P);
        // borde superior
        fill(c, 0xFF1B5E20);
        c.drawRect(x - 3, y, x + w + 3, y + 18, P);
        fill(c, 0xFF43A047);
        c.drawRect(x, y + 2, x + w, y + 14, P);
        fill(c, 0xFF81C784);
        c.drawRect(x + 5, y + 3, x + 13, y + 13, P);
    }

    public static void drawSpikes(Canvas c, float x, float y, float w, float h) {
        int count = Math.max(2, (int) (w / 8));
        float step = w / count;
        for (int i = 0; i < count; i++) {
            float sx = x + i * step;
            fill(c, 0xFFB0BEC5);
            PATH.reset();
            PATH.moveTo(sx, y + h);
            PATH.lineTo(sx + step / 2, y + 2);
            PATH.lineTo(sx + step, y + h);
            PATH.close();
            c.drawPath(PATH, P);
            fill(c, 0xFFECEFF1);
            PATH.reset();
            PATH.moveTo(sx + step / 2, y + 2);
            PATH.lineTo(sx + step / 2 + 2, y + h);
            PATH.lineTo(sx + step / 2 - 2, y + h);
            PATH.close();
            c.drawPath(PATH, P);
        }
    }

    // ───────────────────────────── META ─────────────────────────────

    public static void drawFlagPole(Canvas c, float x, float y, float h, float progress) {
        fill(c, 0xFFCFD8DC);
        c.drawRect(x + 8, y, x + 13, y + h, P);
        fill(c, 0xFFFFD54F);
        c.drawCircle(x + 10.5f, y - 4, 8, P);
        float fy = y + 10 + progress * (h - 70);
        fill(c, 0xFFF44336);
        PATH.reset();
        PATH.moveTo(x + 8, fy);
        PATH.lineTo(x - 34, fy + 14);
        PATH.lineTo(x + 8, fy + 28);
        PATH.close();
        c.drawPath(PATH, P);
        fill(c, 0xFFFFEB3B);
        c.drawCircle(x - 4, fy + 14, 4, P);
        // base
        fill(c, 0xFF546E7A);
        c.drawRect(x - 2, y + h - 10, x + 23, y + h, P);
    }

    public static void drawCastle(Canvas c, float x, float y, float w, float h) {
        fill(c, 0xFF8D3B2A);
        c.drawRect(x, y, x + w, y + h, P);
        fill(c, 0xFFB04A33);
        c.drawRect(x + 6, y + 6, x + w - 6, y + h, P);
        // almenas
        fill(c, 0xFF8D3B2A);
        int merlons = (int) (w / 28);
        for (int i = 0; i < merlons; i++) {
            float mx = x + i * (w / merlons);
            c.drawRect(mx, y - 14, mx + w / merlons * 0.55f, y + 6, P);
        }
        // torre central
        fill(c, 0xFF7A2A1C);
        c.drawRect(x + w / 2 - 18, y - 34, x + w / 2 + 18, y + h, P);
        fill(c, 0xFFB04A33);
        c.drawRect(x + w / 2 - 12, y - 28, x + w / 2 + 12, y + h, P);
        // puerta
        fill(c, 0xFF1B0E08);
        R.set(x + w / 2 - 17, y + h - 50, x + w / 2 + 17, y + h);
        c.drawRoundRect(R, 17, 17, P);
        // ventanas
        fill(c, 0xFFFFD54F);
        c.drawRect(x + 14, y + 28, x + 26, y + 42, P);
        c.drawRect(x + w - 26, y + 28, x + w - 14, y + 42, P);
        // ladrillos
        stroke(c, 0x33800000, 1);
        for (int row = 0; row < h; row += 14) {
            c.drawLine(x, y + row, x + w, y + row, P);
        }
    }

    // ───────────────────────────── BLOQUES Y MONEDA ─────────────────────────────

    public static void drawQuestionBlock(Canvas c, float x, float y, float size, float bounce, boolean empty) {
        float yy = y - bounce;
        fill(c, empty ? 0xFF8D6E63 : 0xFFFFC107);
        R.set(x, yy, x + size, yy + size);
        c.drawRoundRect(R, 5, 5, P);
        fill(c, empty ? 0xFF5D4037 : 0xFFFFA000);
        c.drawRect(x + 2, yy + size - 5, x + size - 2, yy + size - 2, P);
        fill(c, empty ? 0xFF6D4C41 : 0xFFFFE082);
        c.drawRect(x + 2, yy + 2, x + size - 2, yy + 6, P);
        // remaches
        fill(c, 0xFF4E342E);
        c.drawCircle(x + 5, yy + 5, 2, P);
        c.drawCircle(x + size - 5, yy + 5, 2, P);
        c.drawCircle(x + 5, yy + size - 5, 2, P);
        c.drawCircle(x + size - 5, yy + size - 5, 2, P);
        if (!empty) {
            T.setColor(0xFFFFFFFF);
            T.setTextSize(size * 0.62f);
            c.drawText("?", x + size / 2, yy + size * 0.74f, T);
        }
    }

    public static void drawBrickBlock(Canvas c, float x, float y, float size, float bounce) {
        drawBrickTile(c, x, y - bounce, size, size);
    }

    public static void drawCoin(Canvas c, float x, float y, float w, float h, float frame) {
        float k = (float) Math.abs(Math.cos(frame));
        float cw = Math.max(3, w * (0.25f + 0.75f * k));
        float cx = x + w / 2;
        fill(c, 0xFFFFB300);
        R.set(cx - cw / 2, y, cx + cw / 2, y + h);
        c.drawOval(R, P);
        fill(c, 0xFFFFE082);
        R.set(cx - cw / 2 + 2, y + 2, cx + cw / 2 - 2, y + h - 2);
        c.drawOval(R, P);
        fill(c, 0xFFFFA000);
        c.drawRect(cx - 1, y + h * 0.3f, cx + 1, y + h * 0.7f, P);
    }

    public static void drawFloatingText(Canvas c, String text, float x, float y, float alpha, int color) {
        T.setAlpha((int) (255 * alpha));
        T.setTextSize(12);
        T.setStyle(Paint.Style.STROKE);
        T.setStrokeWidth(3);
        T.setColor(0xFF000000);
        c.drawText(text, x, y, T);
        T.setStyle(Paint.Style.FILL);
        T.setColor(color);
        c.drawText(text, x, y, T);
        T.setAlpha(255);
    }

    // ───────────────────────────── JUGADORA ─────────────────────────────

    public static void drawPlayer(Canvas c, float x, float y, float w, float h,
                                  String state, float frame, boolean facingRight, boolean invulnerable) {
        boolean flicker = invulnerable && (System.currentTimeMillis() / 90) % 2 == 0;

        T.setStyle(Paint.Style.STROKE);
        T.setStrokeWidth(3.5f);
        T.setColor(0xFF000000);
        T.setTextSize(9);
        c.drawText("Geane", x + w / 2, y - 8, T);
        T.setStyle(Paint.Style.FILL);
        T.setColor(0xFFFFFFFF);
        c.drawText("Geane", x + w / 2, y - 8, T);

        int save = c.save();
        if (flicker) {
            c.saveLayerAlpha(x - 20, y - 55, x + w + 20, y + h + 10, 115);
        }
        c.translate(x + w / 2, y + h);
        if (!facingRight) c.scale(-1, 1);

        float phase = (float) Math.sin(frame * Math.PI / 2);
        float bob = 0, leg1 = 0, leg2 = 0, arm = 0;
        if ("run".equals(state)) {
            bob = -Math.abs((float) Math.sin(frame * Math.PI)) * 2.5f;
            leg1 = phase * 5;
            leg2 = -phase * 5;
            arm = phase * 4;
        } else if ("jump".equals(state)) {
            bob = -4;
            leg1 = -4;
            leg2 = 3;
            arm = -6;
        } else if ("fall".equals(state)) {
            bob = -1;
            leg1 = 4;
            leg2 = 4;
            arm = 3;
        } else if ("victory".equals(state)) {
            bob = (float) Math.sin(System.currentTimeMillis() / 140.0) * 2;
            arm = -7;
        } else {
            bob = (float) Math.sin(System.currentTimeMillis() / 300.0) * 0.8f;
        }
        c.translate(0, bob);

        // coletas traseras
        fill(c, 0xFF8D4925);
        c.drawCircle(-10, -28, 6, P);
        c.drawCircle(-12, -21, 5, P);
        fill(c, 0xFF00E5FF);
        c.drawRect(-13, -33, -7, -27, P);

        // piernas
        fill(c, 0xFFFFE0B2);
        c.drawRect(-8, -13 + leg1, -3, -2 + leg1, P);
        c.drawRect(3, -13 + leg2, 8, -2 + leg2, P);
        fill(c, 0xFF6D4C41);
        c.drawRect(-9, -4 + leg1, -2, 0 + leg1, P);
        c.drawRect(2, -4 + leg2, 9, 0 + leg2, P);

        // vestido
        fill(c, 0xFFE91E63);
        PATH.reset();
        PATH.moveTo(-8, -28);
        PATH.lineTo(8, -28);
        PATH.lineTo(12, -12);
        PATH.lineTo(-12, -12);
        PATH.close();
        c.drawPath(PATH, P);
        fill(c, 0xFFFF80AB);
        PATH.reset();
        PATH.moveTo(-4, -26);
        PATH.lineTo(4, -26);
        PATH.lineTo(6, -13);
        PATH.lineTo(-6, -13);
        PATH.close();
        c.drawPath(PATH, P);
        fill(c, 0xFFFFFFFF);
        c.drawRect(-8, -13, 8, -10, P);

        // brazos
        fill(c, 0xFFE91E63);
        c.drawRect(-13, -27 + arm, -8, -19 + arm, P);
        c.drawRect(8, -27 - arm, 13, -19 - arm, P);
        fill(c, 0xFFFFE0B2);
        c.drawCircle(-10.5f, -18 + arm, 3, P);
        c.drawCircle(10.5f, -18 - arm, 3, P);

        // cabeza
        fill(c, 0xFFFFE0B2);
        c.drawCircle(0, -33, 8, P);
        // cabello
        fill(c, 0xFF8D4925);
        PATH.reset();
        PATH.addArc(-9, -42, 9, -28, 180, 180);
        c.drawPath(PATH, P);
        c.drawRect(-9, -36, -5, -30, P);
        c.drawRect(5, -36, 9, -30, P);
        // coleta delantera + lazo
        c.drawCircle(11, -32, 5, P);
        c.drawCircle(13, -26, 4, P);
        fill(c, 0xFF00E5FF);
        c.drawRect(9, -37, 14, -32, P);
        // lazo de la cabeza
        fill(c, 0xFFFF4081);
        PATH.reset();
        PATH.moveTo(-2, -42);
        PATH.lineTo(-8, -46);
        PATH.lineTo(-8, -38);
        PATH.close();
        PATH.moveTo(-2, -42);
        PATH.lineTo(4, -46);
        PATH.lineTo(4, -38);
        PATH.close();
        c.drawPath(PATH, P);
        // ojos
        fill(c, 0xFF3E2723);
        c.drawCircle(-3, -33, 1.4f, P);
        c.drawCircle(3, -33, 1.4f, P);
        fill(c, 0xFFFFFFFF);
        c.drawCircle(-3.4f, -33.5f, 0.6f, P);
        c.drawCircle(2.6f, -33.5f, 0.6f, P);
        // boca
        stroke(c, 0xFFD84315, 1);
        c.drawArc(-2.5f, -30, 2.5f, -28.5f, 0, 180, false, P);

        if (flicker) c.restore();
        c.restoreToCount(save);
    }

    // ───────────────────────────── ENEMIGOS ─────────────────────────────

    public static void drawGoomba(Canvas c, float x, float y, float w, float h, float frame, boolean stomped) {
        if (stomped) {
            fill(c, 0xFF8D5524);
            R.set(x, y + h - 10, x + w, y + h);
            c.drawRoundRect(R, 6, 6, P);
            fill(c, 0xFF3E2723);
            c.drawRect(x + 4, y + h - 2, x + 11, y + h, P);
            c.drawRect(x + w - 11, y + h - 2, x + w - 4, y + h, P);
            return;
        }
        float wobble = (float) Math.sin(frame) * 1.5f;
        fill(c, 0xFF6D4C41);
        R.set(x + 1, y + 6 + wobble, x + w - 1, y + h - 6);
        c.drawRoundRect(R, 12, 12, P);
        fill(c, 0xFF8D5524);
        R.set(x + 4, y + 3 + wobble, x + w - 4, y + h - 8);
        c.drawRoundRect(R, 11, 11, P);
        fill(c, 0xFF3E2723);
        c.drawRect(x + 2, y + h - 7, x + 13, y + h, P);
        c.drawRect(x + w - 13, y + h - 7, x + w - 2, y + h, P);
        // ojos
        fill(c, 0xFFFFFFFF);
        c.drawOval(x + 6, y + 10 + wobble, x + 13, y + 18 + wobble, P);
        c.drawOval(x + w - 13, y + 10 + wobble, x + w - 6, y + 18 + wobble, P);
        fill(c, 0xFF000000);
        c.drawCircle(x + 10, y + 14 + wobble, 2, P);
        c.drawCircle(x + w - 10, y + 14 + wobble, 2, P);
        stroke(c, 0xFF3E2723, 2);
        c.drawLine(x + 6, y + 8 + wobble, x + 13, y + 11 + wobble, P);
        c.drawLine(x + w - 6, y + 8 + wobble, x + w - 13, y + 11 + wobble, P);
    }

    public static void drawKoopa(Canvas c, float x, float y, float w, float h, float frame, boolean facingRight) {
        int save = c.save();
        if (!facingRight) {
            c.translate(x + w, 0);
            c.scale(-1, 1);
            c.translate(-x, 0);
        }
        float step = (float) Math.sin(frame) * 2;
        // pies
        fill(c, 0xFFFFC107);
        c.drawRect(x + 4, y + h - 6 + step, x + 12, y + h, P);
        c.drawRect(x + w - 12, y + h - 6 - step, x + w - 4, y + h, P);
        // caparazón
        fill(c, 0xFF1B5E20);
        R.set(x + 2, y + 10, x + w - 2, y + h - 4);
        c.drawRoundRect(R, 12, 12, P);
        fill(c, 0xFF43A047);
        R.set(x + 5, y + 13, x + w - 5, y + h - 8);
        c.drawRoundRect(R, 10, 10, P);
        fill(c, 0xFF2E7D32);
        c.drawCircle(x + w / 2f, y + h / 2f + 2, 8, P);
        c.drawCircle(x + w / 2f - 8, y + h / 2f + 6, 5, P);
        c.drawCircle(x + w / 2f + 8, y + h / 2f + 6, 5, P);
        // cabeza
        fill(c, 0xFFFFEB3B);
        c.drawCircle(x + w - 8, y + 8, 9, P);
        fill(c, 0xFFFBC02D);
        c.drawCircle(x + w - 6, y + 9, 6, P);
        fill(c, 0xFFFFFFFF);
        c.drawCircle(x + w - 5, y + 6, 2.5f, P);
        fill(c, 0xFF000000);
        c.drawCircle(x + w - 4.5f, y + 6, 1.2f, P);
        c.restoreToCount(save);
    }

    public static void drawParatroopa(Canvas c, float x, float y, float w, float h, float frame,
                                     boolean facingRight, boolean stomped) {
        float flap = (float) Math.sin(frame * 2) * 6;
        fill(c, 0xFFFFFFFF);
        PATH.reset();
        PATH.moveTo(x + 4, y + 14);
        PATH.lineTo(x - 12, y + 6 + flap);
        PATH.lineTo(x - 8, y + 24);
        PATH.close();
        c.drawPath(PATH, P);
        PATH.reset();
        PATH.moveTo(x + w - 4, y + 14);
        PATH.lineTo(x + w + 12, y + 6 - flap);
        PATH.lineTo(x + w + 8, y + 24);
        PATH.close();
        c.drawPath(PATH, P);
        drawKoopa(c, x, y, w, h, frame, facingRight);
    }

    public static void drawBat(Canvas c, float x, float y, float w, float h, float frame,
                               boolean facingRight, boolean stomped) {
        float flap = (float) Math.sin(frame * 2.5) * 8;
        fill(c, 0xFF4A148C);
        PATH.reset();
        PATH.moveTo(x + w / 2, y + h / 2);
        PATH.lineTo(x - 12, y + 4 + flap);
        PATH.lineTo(x - 6, y + h / 2);
        PATH.lineTo(x - 14, y + h - 2 - flap);
        PATH.close();
        c.drawPath(PATH, P);
        PATH.reset();
        PATH.moveTo(x + w / 2, y + h / 2);
        PATH.lineTo(x + w + 12, y + 4 - flap);
        PATH.lineTo(x + w + 6, y + h / 2);
        PATH.lineTo(x + w + 14, y + h - 2 + flap);
        PATH.close();
        c.drawPath(PATH, P);
        fill(c, 0xFF6A1B9A);
        R.set(x + 6, y + 6, x + w - 6, y + h - 2);
        c.drawRoundRect(R, 9, 9, P);
        fill(c, 0xFFEF5350);
        c.drawCircle(x + 11, y + 14, 2, P);
        c.drawCircle(x + w - 11, y + 14, 2, P);
        fill(c, 0xFFFFFFFF);
        c.drawCircle(x + 11, y + 14, 1, P);
        c.drawCircle(x + w - 11, y + 14, 1, P);
    }

    public static void drawSpiky(Canvas c, float x, float y, float w, float h, float frame) {
        fill(c, 0xFF0D47A1);
        for (int i = 0; i < 7; i++) {
            float sx = x + 3 + i * (w - 6) / 6f;
            PATH.reset();
            PATH.moveTo(sx - 4, y + 12);
            PATH.lineTo(sx, y - 5);
            PATH.lineTo(sx + 4, y + 12);
            PATH.close();
            c.drawPath(PATH, P);
        }
        fill(c, 0xFF1565C0);
        R.set(x + 3, y + 10, x + w - 3, y + h - 2);
        c.drawRoundRect(R, 11, 11, P);
        fill(c, 0xFF2196F3);
        R.set(x + 7, y + 13, x + w - 7, y + h - 8);
        c.drawRoundRect(R, 8, 8, P);
        fill(c, 0xFFFFFFFF);
        c.drawCircle(x + 11, y + 20, 3, P);
        c.drawCircle(x + w - 11, y + 20, 3, P);
        fill(c, 0xFF000000);
        c.drawCircle(x + 11, y + 20, 1.5f, P);
        c.drawCircle(x + w - 11, y + 20, 1.5f, P);
        fill(c, 0xFF0D47A1);
        c.drawRect(x + 5, y + h - 4, x + 13, y + h, P);
        c.drawRect(x + w - 13, y + h - 4, x + w - 5, y + h, P);
    }
}
