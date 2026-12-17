package com.geane.aventura;

/** Partícula de escombros o efectos. */
public class Particle {
    public float x, y, vx, vy;
    public int color;
    public float size;
    public int life, maxLife;
    public float gravity = 0.25f;

    public Particle(float x, float y, float vx, float vy, int color, float size, int life) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.color = color;
        this.size = size;
        this.life = life;
        this.maxLife = life;
    }

    public void update() {
        x += vx;
        y += vy;
        vy += gravity;
        life--;
    }
}
