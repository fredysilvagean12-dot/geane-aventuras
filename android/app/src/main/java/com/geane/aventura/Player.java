package com.geane.aventura;

import android.graphics.Canvas;

/** Jugadora protagonista: Geane. Física de plataformas portada del juego original. */
public class Player {

    public float startX, startY;
    public float x, y;
    public float width = 28;
    public float height = 38;
    public float vx, vy;

    public float walkSpeed = 3.8f;
    public float runSpeed = 5.8f;
    public float accel = 0.50f;
    public float overspeedDecel = 0.22f;
    public float friction = 0.80f;
    public float gravity = 0.36f;
    public float jumpForce = -14.5f;

    public boolean onGround;
    public boolean facingRight = true;
    public String state = "idle";
    public float animFrame;

    public int lives = 5;
    public boolean invulnerable;
    public int invulnTimer;

    public int coyoteCounter;
    public int jumpBuffer;

    public boolean reachedGoal;
    public int goalAnimationStep;
    public int goalTimer;
    public boolean isDead;

    public Player(float x, float y) {
        this.startX = x;
        this.startY = y;
        this.x = x;
        this.y = y;
    }

    public void resetPosition(float rx, float ry) {
        x = rx;
        y = ry;
        vx = 0;
        vy = 0;
        state = "idle";
        onGround = false;
        reachedGoal = false;
        isDead = false;
        invulnerable = true;
        invulnTimer = 90;
    }

    public void jump() {
        if (coyoteCounter > 0) {
            vy = jumpForce;
            coyoteCounter = 0;
            onGround = false;
        } else {
            jumpBuffer = 6;
        }
    }

    public void cutJump() {
        if (vy < -5.5f) vy = -5.5f;
    }

    public void takeDamage(Game game) {
        if (invulnerable || reachedGoal || isDead) return;

        lives--;
        if (lives > 0) {
            invulnerable = true;
            invulnTimer = 90;
            vy = -6;
            vx = facingRight ? -3 : 3;
            game.floatingTexts.add(new FloatingText("-1 VIDA", x - 10, y - 15, 0xFFFF5252));
        } else {
            die(game);
        }
    }

    public void die(Game game) {
        if (isDead) return;
        isDead = true;
        state = "dead";
        vy = -10;
        vx = 0;
        game.floatingTexts.add(new FloatingText("¡GAME OVER!", x - 20, y - 20, 0xFFFF1744));
    }

    public void update(Keys keys, Level level, Game game) {
        if (reachedGoal) {
            updateGoalSequence(level, game);
            return;
        }

        if (isDead) {
            y += vy;
            vy += 0.4f;
            return;
        }

        if (invulnerable) {
            invulnTimer--;
            if (invulnTimer <= 0) invulnerable = false;
        }

        float maxSpeed = keys.run ? runSpeed : walkSpeed;
        if (keys.left) {
            if (vx > -maxSpeed) {
                vx -= accel;
                if (vx < -maxSpeed) vx = -maxSpeed;
            } else {
                vx = Math.min(-maxSpeed, vx + overspeedDecel);
            }
            facingRight = false;
        } else if (keys.right) {
            if (vx < maxSpeed) {
                vx += accel;
                if (vx > maxSpeed) vx = maxSpeed;
            } else {
                vx = Math.max(maxSpeed, vx - overspeedDecel);
            }
            facingRight = true;
        } else {
            vx *= friction;
            if (Math.abs(vx) < 0.1f) vx = 0;
        }

        if (onGround) {
            coyoteCounter = 6;
        } else if (coyoteCounter > 0) {
            coyoteCounter--;
        }

        if (jumpBuffer > 0) {
            jumpBuffer--;
            if (onGround) jump();
        }

        vy += gravity;
        if (vy > 11) vy = 11;

        x += vx;
        handleHorizontalCollision(level);

        y += vy;
        onGround = false;
        handleVerticalCollision(level, game);

        if (x < 0) x = 0;
        if (y > level.pixelHeight + 50) {
            if (lives > 1) {
                lives--;
                game.floatingTexts.add(new FloatingText("-1 VIDA", x, level.pixelHeight - 80, 0xFFFF5252));
                float[] respawn = level.getSafeRespawn(x);
                resetPosition(respawn[0], respawn[1]);
            } else {
                die(game);
            }
        }

        if (!onGround) {
            state = vy < 0 ? "jump" : "fall";
        } else if (Math.abs(vx) > 0.4f) {
            state = "run";
            animFrame += Math.abs(vx) * 0.06f;
        } else {
            state = "idle";
            animFrame = 0;
        }
    }

    private void handleHorizontalCollision(Level level) {
        float checkTop = y + 6;
        float checkBottom = y + height - 8;

        if (vx > 0) {
            float rightX = x + width;
            if (level.isSolid(rightX, checkTop) || level.isSolid(rightX, checkBottom)) {
                x = (float) Math.floor(rightX / Level.TILE) * Level.TILE - width;
                vx = 0;
            }
        } else if (vx < 0) {
            float leftX = x;
            if (level.isSolid(leftX, checkTop) || level.isSolid(leftX, checkBottom)) {
                x = (float) (Math.floor(leftX / Level.TILE) + 1) * Level.TILE;
                vx = 0;
            }
        }
    }

    private void handleVerticalCollision(Level level, Game game) {
        if (vy < 0) {
            float headY = y;
            float leftHeadX = x + 6;
            float rightHeadX = x + width - 6;

            Block hitBlock = level.getBlockAt(leftHeadX, headY);
            if (hitBlock == null) hitBlock = level.getBlockAt(rightHeadX, headY);
            if (hitBlock != null) {
                y = (float) (Math.floor(headY / Level.TILE) + 1) * Level.TILE;
                vy = 0;
                hitBlock.bump(game);
            } else if (level.isSolid(leftHeadX, headY) || level.isSolid(rightHeadX, headY)) {
                y = (float) (Math.floor(headY / Level.TILE) + 1) * Level.TILE;
                vy = 0;
            }
        }

        if (vy >= 0) {
            float feetY = y + height;
            float leftFootX = x + 6;
            float rightFootX = x + width - 6;

            if (level.isSolid(leftFootX, feetY) || level.isSolid(rightFootX, feetY)) {
                y = (float) Math.floor(feetY / Level.TILE) * Level.TILE - height;
                vy = 0;
                onGround = true;
            }
        }
    }

    private void updateGoalSequence(Level level, Game game) {
        goalTimer++;

        if (goalAnimationStep == 0) {
            state = "victory";
            level.flagProgress = Math.min(1, level.flagProgress + 0.03f);
            y += 3.5f;
            if (level.flagPole != null
                    && y >= level.flagPole[1] + level.flagPole[2] - height - 16) {
                y = level.flagPole[1] + level.flagPole[2] - height - 16;
                goalAnimationStep = 1;
                goalTimer = 0;
            }
        } else if (goalAnimationStep == 1) {
            facingRight = true;
            state = "run";
            animFrame += 0.2f;
            x += 2.2f;

            y += 2;
            float feetY = y + height;
            if (level.isSolid(x + 10, feetY)) {
                y = (float) Math.floor(feetY / Level.TILE) * Level.TILE - height;
            }

            if (level.castle != null && x >= level.castle[0] + level.castle[2] / 2f - 10) {
                goalAnimationStep = 2;
                goalTimer = 0;
            }
        } else if (goalAnimationStep == 2) {
            state = "idle";
            if (goalTimer > 60) game.onLevelCompleted();
        }
    }

    public void draw(Canvas c) {
        if (goalAnimationStep == 2) return;
        SpriteRenderer.drawPlayer(c, x, y, width, height, state, animFrame, facingRight, invulnerable);
    }
}
