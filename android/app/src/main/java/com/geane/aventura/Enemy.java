package com.geane.aventura;

/** Enemigos del juego: goomba, koopa, spiky, paratroopa y murciélago. */
public class Enemy {
    public float x, y, width, height;
    public String type;
    public float baseSpeed;
    public float vx;
    public boolean facingRight;
    public float vy;
    public float gravity = 0.45f;
    public boolean onGround;
    public boolean isAlive = true;
    public boolean isStomped;
    public int stompTimer;
    public float frame;

    public boolean isFlying;
    public float baseY;
    public float airAmplitude = 26;
    public float phase;

    public Enemy(float x, float y, float width, float height, String type, float speed, boolean isFlying, float baseY) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.type = type;
        this.baseSpeed = speed;
        this.vx = -speed;
        this.facingRight = false;
        this.isFlying = isFlying || "paratroopa".equals(type) || "bat".equals(type);
        this.baseY = baseY;
        this.phase = (float) (Math.random() * Math.PI * 2);
    }

    public void update(Level level, Player player) {
        if (isStomped) {
            stompTimer++;
            if (stompTimer > 35) isAlive = false;
            return;
        }

        if (isFlying) {
            frame += 0.18f;
            x += vx;
            if (vx != 0) facingRight = vx > 0;

            if (x < 24) {
                x = 24;
                vx = Math.abs(vx);
            }
            if (x + width > level.pixelWidth - 24) {
                x = level.pixelWidth - 24 - width;
                vx = -Math.abs(vx);
            }

            float aheadX = vx > 0 ? x + width : x;
            if (level.isSolid(aheadX, y + height / 2f)) vx = -vx;

            phase += 0.05f;
            float nextY = baseY + (float) Math.sin(phase) * airAmplitude;
            if (!level.isSolid(x + width / 2f, nextY + 4)
                    && !level.isSolid(x + width / 2f, nextY + height - 4)) {
                y = nextY;
            }
            return;
        }

        frame += 0.1f;
        vy += gravity;
        if (vy > 8) vy = 8;

        x += vx;
        if (vx != 0) facingRight = vx > 0;

        float checkY = y + height / 2f;
        if (level.isSolid(x + (vx > 0 ? width : 0), checkY)) vx = -vx;

        y += vy;
        onGround = false;

        float feetY = y + height;
        if (level.isSolid(x + 4, feetY) || level.isSolid(x + width - 4, feetY)) {
            y = (float) Math.floor(feetY / Level.TILE) * Level.TILE - height;
            vy = 0;
            onGround = true;
        }

        if (onGround) {
            float aheadX = vx > 0 ? x + width + 4 : x - 4;
            if (!level.isSolid(aheadX, y + height + 6)) vx = -vx;
        }

        if (y > level.pixelHeight + 100) isAlive = false;
    }

    public boolean stomp(Game game) {
        if ("spiky".equals(type)) return false;

        if (isFlying) {
            isFlying = false;
            type = "bat".equals(type) ? "goomba" : "koopa";
            vx = (facingRight ? 1 : -1) * baseSpeed;
            vy = 0;
            game.addScore(200);
            game.floatingTexts.add(new FloatingText("+200", x + 4, y - 10, 0xFFFFD700));
            return true;
        }

        isStomped = true;
        vx = 0;
        vy = 0;
        game.addScore(200);
        game.floatingTexts.add(new FloatingText("+200", x + 4, y - 10, 0xFFFFD700));
        return true;
    }

    public void draw(android.graphics.Canvas c) {
        if (!isAlive) return;
        switch (type) {
            case "koopa": SpriteRenderer.drawKoopa(c, x, y, width, height, frame, facingRight); break;
            case "paratroopa": SpriteRenderer.drawParatroopa(c, x, y, width, height, frame, facingRight, isStomped); break;
            case "bat": SpriteRenderer.drawBat(c, x, y, width, height, frame, facingRight, isStomped); break;
            case "spiky": SpriteRenderer.drawSpiky(c, x, y, width, height, frame); break;
            default: SpriteRenderer.drawGoomba(c, x, y, width, height, frame, isStomped); break;
        }
    }
}
