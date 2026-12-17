package com.geane.aventura;

import android.content.Context;
import android.graphics.Canvas;
import android.view.MotionEvent;
import android.view.SurfaceHolder;
import android.view.SurfaceView;

/**
 * Superficie de dibujo y bucle de juego a 60 FPS fijos.
 * Toda la lógica y los gráficos se dibujan con Canvas (sin librerías externas).
 */
public class GameView extends SurfaceView implements SurfaceHolder.Callback, Runnable {

    private static final long FRAME_NS = 16_666_667L;

    private final SurfaceHolder holder;
    private Thread thread;
    private volatile boolean running;
    private Game game;

    private int viewWidth = 1;
    private int viewHeight = 1;
    private float scale = 1f;
    private float offsetX = 0f;
    private float offsetY = 0f;

    public GameView(Context context) {
        super(context);
        holder = getHolder();
        holder.addCallback(this);
        setFocusable(true);
        setKeepScreenOn(true);
    }

    @Override
    public void surfaceCreated(SurfaceHolder holder) {
        if (game == null) game = new Game(getContext());
        running = true;
        thread = new Thread(this, "GeaneGameLoop");
        thread.start();
    }

    @Override
    public void surfaceChanged(SurfaceHolder holder, int format, int width, int height) {
        viewWidth = Math.max(1, width);
        viewHeight = Math.max(1, height);
        scale = Math.min(viewWidth / (float) Game.WIDTH, viewHeight / (float) Game.HEIGHT);
        offsetX = (viewWidth - Game.WIDTH * scale) / 2f;
        offsetY = (viewHeight - Game.HEIGHT * scale) / 2f;
    }

    @Override
    public void surfaceDestroyed(SurfaceHolder holder) {
        stopLoop();
    }

    private void stopLoop() {
        running = false;
        Thread t = thread;
        thread = null;
        if (t != null) {
            try {
                t.join(600);
            } catch (InterruptedException ignored) {
                Thread.currentThread().interrupt();
            }
        }
    }

    @Override
    public void run() {
        long last = System.nanoTime();
        long acc = 0;
        while (running) {
            long now = System.nanoTime();
            long delta = now - last;
            last = now;
            if (delta > 250_000_000L) delta = 250_000_000L;
            acc += delta;

            int steps = 0;
            while (acc >= FRAME_NS && steps < 5) {
                if (game != null) game.update();
                acc -= FRAME_NS;
                steps++;
            }

            Canvas canvas = null;
            try {
                canvas = holder.lockCanvas();
                if (canvas != null) {
                    canvas.drawColor(0xFF000000);
                    canvas.save();
                    canvas.translate(offsetX, offsetY);
                    canvas.scale(scale, scale);
                    if (game != null) game.render(canvas);
                    canvas.restore();
                }
            } finally {
                if (canvas != null) {
                    try {
                        holder.unlockCanvasAndPost(canvas);
                    } catch (IllegalStateException ignored) {
                        // Superficie destruida durante el dibujado.
                    }
                }
            }

            long frameTime = System.nanoTime() - now;
            long sleep = (FRAME_NS - frameTime) / 1_000_000L;
            if (sleep > 0) {
                try {
                    Thread.sleep(sleep);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    running = false;
                }
            }
        }
    }

    @Override
    public boolean onTouchEvent(MotionEvent event) {
        if (game == null) return true;
        game.handleTouch(event, scale, offsetX, offsetY);
        return true;
    }

    public void onHostPause() {
        if (game != null) game.onHostPause();
    }

    public void onHostResume() {
        if (game != null) game.onHostResume();
    }

    public boolean handleBack() {
        return game != null && game.onBackPressed();
    }
}
