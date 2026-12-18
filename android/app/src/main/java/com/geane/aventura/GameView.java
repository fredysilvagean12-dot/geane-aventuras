package com.geane.aventura;

import android.content.Context;
import android.graphics.Canvas;
import android.util.Log;
import android.view.MotionEvent;
import android.view.Surface;
import android.view.SurfaceHolder;
import android.view.SurfaceView;

/**
 * Superficie de dibujo y bucle de juego a 60 FPS fijos.
 * Toda la lógica y los gráficos se dibujan con Canvas (sin librerías externas).
 */
public class GameView extends SurfaceView implements SurfaceHolder.Callback, Runnable {

    private static final String TAG = "GeaneGameView";
    private static final long FRAME_NS = 16_666_667L;

    private final SurfaceHolder holder;
    private final Object lifecycleLock = new Object();
    private Thread thread;
    private volatile boolean running;
    private volatile boolean surfaceReady;
    private Game game;

    private volatile int viewWidth = 1;
    private volatile int viewHeight = 1;
    private volatile float scale = 1f;
    private volatile float offsetX = 0f;
    private volatile float offsetY = 0f;

    public GameView(Context context) {
        super(context);
        holder = getHolder();
        holder.addCallback(this);
        setFocusable(true);
        setKeepScreenOn(true);
    }

    @Override
    public void surfaceCreated(SurfaceHolder holder) {
        synchronized (lifecycleLock) {
            stopLoopLocked();
            if (game == null) {
                game = new Game(getContext());
            }
            surfaceReady = true;
            running = true;
            thread = new Thread(this, "GeaneGameLoop");
            thread.start();
        }
    }

    @Override
    public void surfaceChanged(SurfaceHolder holder, int format, int width, int height) {
        updateViewport(width, height);
    }

    @Override
    public void surfaceDestroyed(SurfaceHolder holder) {
        synchronized (lifecycleLock) {
            surfaceReady = false;
            stopLoopLocked();
        }
    }

    private void updateViewport(int width, int height) {
        int w = Math.max(1, width);
        int h = Math.max(1, height);
        float s = Math.min(w / (float) Game.WIDTH, h / (float) Game.HEIGHT);
        viewWidth = w;
        viewHeight = h;
        scale = s;
        offsetX = (w - Game.WIDTH * s) / 2f;
        offsetY = (h - Game.HEIGHT * s) / 2f;
    }

    private void stopLoopLocked() {
        running = false;
        Thread t = thread;
        thread = null;
        if (t != null) {
            boolean retry = true;
            while (retry) {
                try {
                    t.join(1500);
                    retry = false;
                } catch (InterruptedException ignored) {
                    Thread.currentThread().interrupt();
                    retry = false;
                }
            }
            if (t.isAlive()) {
                t.interrupt();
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
                if (game != null) {
                    try {
                        game.update();
                    } catch (Throwable t) {
                        Log.e(TAG, "Error en update()", t);
                    }
                }
                acc -= FRAME_NS;
                steps++;
            }

            Surface surface = holder.getSurface();
            if (surfaceReady && surface != null && surface.isValid()) {
                Canvas canvas = null;
                try {
                    canvas = holder.lockCanvas();
                    if (canvas != null) {
                        int cw = canvas.getWidth();
                        int ch = canvas.getHeight();
                        if (cw > 1 && ch > 1 && (cw != viewWidth || ch != viewHeight)) {
                            updateViewport(cw, ch);
                        }
                        canvas.drawColor(0xFF000000);
                        canvas.save();
                        canvas.translate(offsetX, offsetY);
                        canvas.scale(scale, scale);
                        if (game != null) {
                            game.render(canvas);
                        }
                        canvas.restore();
                    }
                } catch (IllegalArgumentException | IllegalStateException e) {
                    // La superficie puede invalidarse durante la rotación a horizontal al abrir.
                    Log.w(TAG, "Superficie no disponible durante el dibujado", e);
                } catch (Throwable t) {
                    Log.e(TAG, "Error inesperado al dibujar", t);
                } finally {
                    if (canvas != null) {
                        try {
                            holder.unlockCanvasAndPost(canvas);
                        } catch (IllegalArgumentException | IllegalStateException ignored) {
                            // Superficie destruida durante el dibujado.
                        }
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
