package com.geane.aventura;

/** Texto flotante de puntuación o avisos. */
public class FloatingText {
    public String text;
    public float x, y;
    public int color;
    public int life, maxLife;
    public float vy = -1.2f;

    public FloatingText(String text, float x, float y, int color, int life) {
        this.text = text;
        this.x = x;
        this.y = y;
        this.color = color;
        this.life = life;
        this.maxLife = life;
    }

    public FloatingText(String text, float x, float y, int color) {
        this(text, x, y, color, 45);
    }

    public void update() {
        y += vy;
        life--;
    }
}
