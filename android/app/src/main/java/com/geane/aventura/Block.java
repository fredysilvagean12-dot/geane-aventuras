package com.geane.aventura;

/** Bloque interactivo: interrogación (moneda) o ladrillo rompible. */
public class Block {
    public float x, y;
    public float size, width, height;
    public String type;      // "question", "brick", "solid"
    public String content;   // "coin", "empty"
    public boolean isEmpty;
    public boolean isDestroyed;
    public boolean visible = true;
    public float bumpOffset;
    public boolean bumping;
    public float bumpTimer;

    public Block(float x, float y, float size, String type, String content) {
        this.x = x;
        this.y = y;
        this.size = size;
        this.width = size;
        this.height = size;
        this.type = type;
        this.content = content;
    }

    public void bump(Game game) {
        if (bumping) return;

        if ("question".equals(type)) {
            if (!isEmpty) {
                isEmpty = true;
                bumping = true;
                bumpTimer = 0;
                game.addScore(100);
                game.addCoin();
                game.poppingCoins.add(new PoppingCoin(x + (size - 20) / 2f, y - 10));
                game.floatingTexts.add(new FloatingText("+100", x + 4, y - 12, 0xFFFFD700));
            } else {
                bumping = true;
                bumpTimer = 0;
            }
        } else if ("brick".equals(type)) {
            bumping = true;
            bumpTimer = 0;
            if ("coin".equals(content) && !isEmpty) {
                isEmpty = true;
                game.addScore(100);
                game.addCoin();
                game.poppingCoins.add(new PoppingCoin(x + (size - 20) / 2f, y - 10));
                game.floatingTexts.add(new FloatingText("+100", x + 4, y - 12, 0xFFFFD700));
            } else {
                game.spawnBrickDebris(x + size / 2f, y + size / 2f);
                game.addScore(50);
                isDestroyed = true;
            }
        }
    }

    public void update() {
        if (bumping) {
            bumpTimer += 0.2f;
            bumpOffset = (float) Math.sin(bumpTimer * Math.PI) * 8f;
            if (bumpTimer >= 1f) {
                bumping = false;
                bumpOffset = 0;
            }
        }
    }
}
