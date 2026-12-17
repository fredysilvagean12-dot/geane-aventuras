package com.geane.aventura;

/** Moneda coleccionable del escenario. */
public class Coin {
    public float x, y, width, height;
    public float frame;
    public boolean collected;

    public Coin(float x, float y, float width, float height) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.frame = (float) (Math.random() * 4);
    }

    public void update() {
        frame += 0.12f;
    }
}
