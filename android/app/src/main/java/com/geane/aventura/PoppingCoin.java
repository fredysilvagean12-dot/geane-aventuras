package com.geane.aventura;

/** Moneda que sale de un bloque al golpearlo desde abajo. */
public class PoppingCoin {
    public float x, y, vy = -6f;
    public float gravity = 0.35f;
    public float frame;
    public int life = 35;

    public PoppingCoin(float x, float y) {
        this.x = x;
        this.y = y;
    }

    public void update() {
        y += vy;
        vy += gravity;
        frame += 0.2f;
        life--;
    }
}
