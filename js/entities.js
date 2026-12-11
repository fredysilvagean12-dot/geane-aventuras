// Entity Classes for Geane Aventuras

// --- PARTICLES & FLOATING TEXTS ---
class Particle {
  constructor(x, y, vx, vy, color, size, life = 30) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.size = size;
    this.maxLife = life;
    this.life = life;
    this.gravity = 0.25;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += this.gravity;
    this.life--;
  }

  draw(ctx) {
    const alpha = Math.max(0, this.life / this.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x, this.y, this.size, this.size);
    ctx.restore();
  }
}

class FloatingText {
  constructor(text, x, y, color = '#ffd700', life = 45) {
    this.text = text;
    this.x = x;
    this.y = y;
    this.color = color;
    this.maxLife = life;
    this.life = life;
    this.vy = -1.2;
  }

  update() {
    this.y += this.vy;
    this.life--;
  }

  draw(ctx) {
    const alpha = Math.max(0, this.life / this.maxLife);
    window.spriteRenderer.drawFloatingText(ctx, this.text, this.x, this.y, alpha, this.color);
  }
}

class PoppingCoin {
  constructor(x, y) {
    this.x = x;
    this.startY = y;
    this.y = y;
    this.vy = -6;
    this.gravity = 0.35;
    this.frame = 0;
    this.life = 35;
  }

  update() {
    this.y += this.vy;
    this.vy += this.gravity;
    this.frame += 0.2;
    this.life--;
  }

  draw(ctx) {
    if (this.life > 0) {
      window.spriteRenderer.drawCoin(ctx, this.x, this.y, 20, 20, this.frame);
    }
  }
}

// --- INTERACTIVE BLOCKS ---
class Block {
  constructor(x, y, size = 32, type = 'question', content = 'coin') {
    this.x = x;
    this.y = y;
    this.size = size;
    this.width = size;
    this.height = size;
    this.type = type; // 'question', 'brick', 'solid'
    this.content = content; // 'coin', 'empty'
    this.isEmpty = false;
    this.visible = true;
    this.isDestroyed = false;
    this.bumpOffset = 0;
    this.bumping = false;
    this.bumpTimer = 0;
  }

  bump(game) {
    if (this.bumping) return;

    if (this.type === 'question') {
      if (!this.isEmpty) {
        this.isEmpty = true;
        this.bumping = true;
        this.bumpTimer = 0;

        // Pop coin & give points
        game.addScore(100);
        game.addCoin();
        game.poppingCoins.push(new PoppingCoin(this.x + (this.size - 20) / 2, this.y - 10));
        game.floatingTexts.push(new FloatingText('+100', this.x + 4, this.y - 12));
        window.soundFX.playCoin();
      } else {
        this.bumping = true;
        this.bumpTimer = 0;
        window.soundFX.playBump();
      }
    } else if (this.type === 'brick') {
      this.bumping = true;
      this.bumpTimer = 0;

      if (this.content === 'coin' && !this.isEmpty) {
        this.isEmpty = true;
        game.addScore(100);
        game.addCoin();
        game.poppingCoins.push(new PoppingCoin(this.x + (this.size - 20) / 2, this.y - 10));
        game.floatingTexts.push(new FloatingText('+100', this.x + 4, this.y - 12));
        window.soundFX.playCoin();
      } else {
        // Break brick debris effect
        window.soundFX.playBreak();
        game.spawnBrickDebris(this.x + this.size / 2, this.y + this.size / 2);
        game.addScore(50);
        // Mark for removal if breakable
        this.isDestroyed = true;
      }
    } else {
      window.soundFX.playBump();
    }
  }

  update() {
    if (this.bumping) {
      this.bumpTimer += 0.2;
      this.bumpOffset = Math.sin(this.bumpTimer * Math.PI) * 8;
      if (this.bumpTimer >= 1) {
        this.bumping = false;
        this.bumpOffset = 0;
      }
    }
  }

  draw(ctx, theme = 1) {
    if (this.type === 'question') {
      window.spriteRenderer.drawQuestionBlock(ctx, this.x, this.y, this.size, this.bumpOffset, this.isEmpty);
    } else if (this.type === 'brick') {
      window.spriteRenderer.drawBrickBlock(ctx, this.x, this.y, this.size, this.bumpOffset, theme);
    }
  }
}

// --- COLLECTIBLE COIN ---
class Coin {
  constructor(x, y, size = 20) {
    this.x = x;
    this.y = y;
    this.width = size;
    this.height = size;
    this.frame = Math.random() * 4;
    this.collected = false;
  }

  update() {
    this.frame += 0.12;
  }

  draw(ctx) {
    if (!this.collected) {
      window.spriteRenderer.drawCoin(ctx, this.x, this.y, this.width, this.height, this.frame);
    }
  }
}

// --- ENEMIES ---
class Enemy {
  constructor(x, y, width = 32, height = 30, type = 'goomba', speed = 1.2) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.type = type; // 'goomba', 'koopa', 'spiky', 'piranha', 'paratroopa', 'bat'
    this.baseSpeed = speed;
    this.vx = -speed;
    this.facingRight = this.vx > 0;
    this.vy = 0;
    this.gravity = 0.45;
    this.onGround = false;
    this.isAlive = true;
    this.isStomped = false;
    this.stompTimer = 0;
    this.frame = 0;

    // Enemigos voladores: patrullan en el aire con vaivén senoidal.
    this.isFlying = type === 'paratroopa' || type === 'bat';
    this.baseY = y;
    this.airAmplitude = 26;
    this.phase = Math.random() * Math.PI * 2;

    // For piranha in pipes
    this.initialY = y;
    this.piranhaTimer = 0;
  }

  update(level, player) {
    if (this.isStomped) {
      this.stompTimer++;
      if (this.stompTimer > 35) {
        this.isAlive = false;
      }
      return;
    }

    if (this.type === 'piranha') {
      // Submerges and rises from pipe periodically
      this.piranhaTimer += 0.03;
      const offset = Math.sin(this.piranhaTimer) * 36;
      this.y = this.initialY - Math.max(0, offset);
      this.frame += 0.15;
      return;
    }

    if (this.isFlying) {
      // Patrulla aérea: avanza, rebota y oscila arriba/abajo.
      this.frame += 0.18;
      this.x += this.vx;
      if (this.vx !== 0) this.facingRight = this.vx > 0;

      if (this.x < 24) {
        this.x = 24;
        this.vx = Math.abs(this.vx);
      }
      if (this.x + this.width > level.pixelWidth - 24) {
        this.x = level.pixelWidth - 24 - this.width;
        this.vx = -Math.abs(this.vx);
      }

      // Rebote contra muros, tuberías o bloques.
      const aheadX = this.vx > 0 ? this.x + this.width : this.x;
      if (level.isSolid(aheadX, this.y + this.height / 2)) {
        this.vx = -this.vx;
      }

      // Vaivén senoidal suave, sin atravesar techo ni suelo.
      this.phase += 0.05;
      const nextY = this.baseY + Math.sin(this.phase) * this.airAmplitude;
      if (!level.isSolid(this.x + this.width / 2, nextY + 4) &&
          !level.isSolid(this.x + this.width / 2, nextY + this.height - 4)) {
        this.y = nextY;
      }
      return;
    }

    // Normal ground patrol enemy physics
    this.frame += 0.1;
    this.vy += this.gravity;
    if (this.vy > 8) this.vy = 8;

    // Horizontal movement & collision with walls/edges
    this.x += this.vx;
    if (this.vx !== 0) this.facingRight = this.vx > 0;

    // Check collision with solid tiles
    const checkY = this.y + this.height / 2;
    if (level.isSolid(this.x + (this.vx > 0 ? this.width : 0), checkY)) {
      this.vx = -this.vx;
    }

    // Vertical movement & ground collision
    this.y += this.vy;
    this.onGround = false;

    // Check feet collision with ground/blocks
    const feetY = this.y + this.height;
    if (level.isSolid(this.x + 4, feetY) || level.isSolid(this.x + this.width - 4, feetY)) {
      this.y = Math.floor(feetY / 32) * 32 - this.height;
      this.vy = 0;
      this.onGround = true;
    }

    // Edge detection so enemies don't walk mindlessly into bottomless pits
    if (this.onGround) {
      const aheadX = this.vx > 0 ? this.x + this.width + 4 : this.x - 4;
      if (!level.isSolid(aheadX, this.y + this.height + 6)) {
        this.vx = -this.vx;
      }
    }

    // Desactivar enemigos que caen al vacío
    if (this.y > level.pixelHeight + 100) {
      this.isAlive = false;
    }
  }

  stomp(game) {
    if (this.type === 'spiky') {
      // Spiky enemies cannot be stomped; they hurt Geane instead!
      return false;
    }

    if (this.isFlying) {
      // Al pisarla pierde las alas y cae como enemigo caminante.
      this.isFlying = false;
      this.type = this.type === 'bat' ? 'goomba' : 'koopa';
      this.vx = (this.facingRight ? 1 : -1) * this.baseSpeed;
      this.vy = 0;
      window.soundFX.playStomp();
      game.addScore(200);
      game.floatingTexts.push(new FloatingText('+200', this.x + 4, this.y - 10));
      return true;
    }

    this.isStomped = true;
    this.vx = 0;
    this.vy = 0;
    window.soundFX.playStomp();
    game.addScore(200);
    game.floatingTexts.push(new FloatingText('+200', this.x + 4, this.y - 10));
    return true;
  }

  draw(ctx) {
    if (!this.isAlive) return;

    if (this.type === 'goomba') {
      window.spriteRenderer.drawGoomba(ctx, this.x, this.y, this.width, this.height, this.frame, this.isStomped);
    } else if (this.type === 'koopa') {
      window.spriteRenderer.drawKoopa(ctx, this.x, this.y, this.width, this.height, this.frame, this.facingRight);
    } else if (this.type === 'paratroopa') {
      window.spriteRenderer.drawParatroopa(ctx, this.x, this.y, this.width, this.height, this.frame, this.facingRight, this.isStomped);
    } else if (this.type === 'bat') {
      window.spriteRenderer.drawBat(ctx, this.x, this.y, this.width, this.height, this.frame, this.facingRight, this.isStomped);
    } else if (this.type === 'spiky') {
      window.spriteRenderer.drawSpiky(ctx, this.x, this.y, this.width, this.height, this.frame);
    } else if (this.type === 'piranha') {
      window.spriteRenderer.drawPiranha(ctx, this.x, this.y, this.width, this.height, this.frame);
    }
  }
}

// --- PLAYER: GEANE ---
class Player {
  constructor(x, y) {
    this.startX = x;
    this.startY = y;
    this.x = x;
    this.y = y;
    this.width = 28;
    this.height = 38;

    this.vx = 0;
    this.vy = 0;

    // Movement parameters (RUN = 5.8, aprox. 1.53x la velocidad normal)
    this.walkSpeed = 3.8;
    this.runSpeed = 5.8;
    this.accel = 0.50;
    this.overspeedDecel = 0.22; // frenado suave al soltar RUN
    this.friction = 0.80;
    this.gravity = 0.36;
    this.jumpForce = -14.5;

    // States
    this.onGround = false;
    this.facingRight = true;
    this.state = 'idle'; // 'idle', 'run', 'jump', 'fall', 'victory', 'dead'
    this.animFrame = 0;

    // Health, Lives & Invulnerability
    this.lives = 5;
    this.invulnerable = false;
    this.invulnTimer = 0;

    // Coyote time & Jump buffering
    this.coyoteCounter = 0;
    this.jumpBuffer = 0;

    // Level progression
    this.reachedGoal = false;
    this.goalAnimationStep = 0;
    this.goalTimer = 0;
    this.isDead = false;
  }

  resetPosition(x, y) {
    this.x = x || this.startX;
    this.y = y || this.startY;
    this.vx = 0;
    this.vy = 0;
    this.state = 'idle';
    this.onGround = false;
    this.reachedGoal = false;
    this.isDead = false;
    this.invulnerable = true;
    this.invulnTimer = 90;
  }

  jump() {
    if (this.coyoteCounter > 0) {
      this.vy = this.jumpForce;
      this.coyoteCounter = 0;
      this.onGround = false;
      window.soundFX.playJump();
    } else {
      this.jumpBuffer = 6; // buffer jump for 6 frames
    }
  }

  cutJump() {
    // Variable jump height: release early to jump lower
    if (this.vy < -5.5) {
      this.vy = -5.5;
    }
  }

  takeDamage(game) {
    if (this.invulnerable || this.reachedGoal || this.isDead) return;

    this.lives--;
    window.soundFX.playHurt();

    if (this.lives > 0) {
      this.invulnerable = true;
      this.invulnTimer = 90; // 1.5s invulnerability
      this.vy = -6;
      this.vx = this.facingRight ? -3 : 3;
      game.floatingTexts.push(new FloatingText('-1 VIDA', this.x - 10, this.y - 15, '#ff5252'));
    } else {
      this.die(game);
    }
  }

  die(game) {
    if (this.isDead) return;
    this.isDead = true;
    this.state = 'dead';
    this.vy = -10;
    this.vx = 0;
    window.soundFX.playGameOver();
    game.floatingTexts.push(new FloatingText('¡GAME OVER!', this.x - 20, this.y - 20, '#ff1744'));
  }

  update(keys, level, game) {
    // 1. Victory sequence animation
    if (this.reachedGoal) {
      this.updateGoalSequence(level, game);
      return;
    }

    // 2. Dead animation
    if (this.isDead) {
      this.y += this.vy;
      this.vy += 0.4;
      return;
    }

    // 3. Invulnerability counter
    if (this.invulnerable) {
      this.invulnTimer--;
      if (this.invulnTimer <= 0) {
        this.invulnerable = false;
      }
    }

    // 4. Movement input
    // RUN (botón B en pantalla / Shift o X en teclado) eleva la velocidad
    // máxima mientras se mantiene; al soltarlo se vuelve a la normal con
    // una desaceleración progresiva en lugar de un corte brusco.
    const maxSpeed = keys.run ? this.runSpeed : this.walkSpeed;
    if (keys.left) {
      if (this.vx > -maxSpeed) {
        this.vx -= this.accel;
        if (this.vx < -maxSpeed) this.vx = -maxSpeed;
      } else {
        this.vx = Math.min(-maxSpeed, this.vx + this.overspeedDecel);
      }
      this.facingRight = false;
    } else if (keys.right) {
      if (this.vx < maxSpeed) {
        this.vx += this.accel;
        if (this.vx > maxSpeed) this.vx = maxSpeed;
      } else {
        this.vx = Math.max(maxSpeed, this.vx - this.overspeedDecel);
      }
      this.facingRight = true;
    } else {
      this.vx *= this.friction;
      if (Math.abs(this.vx) < 0.1) this.vx = 0;
    }

    // 5. Coyote time & jump buffer
    if (this.onGround) {
      this.coyoteCounter = 6;
    } else if (this.coyoteCounter > 0) {
      this.coyoteCounter--;
    }

    if (this.jumpBuffer > 0) {
      this.jumpBuffer--;
      if (this.onGround) {
        this.jump();
      }
    }

    // 6. Gravity
    this.vy += this.gravity;
    if (this.vy > 11) this.vy = 11;

    // 7. Horizontal Collision
    this.x += this.vx;
    this.handleHorizontalCollision(level);

    // 8. Vertical Collision & Head bumping
    this.y += this.vy;
    this.onGround = false;
    this.handleVerticalCollision(level, game);

    // 9. Level boundaries & Pit check
    if (this.x < 0) this.x = 0;
    if (this.y > level.pixelHeight + 50) {
      // Fell into pit: cuesta una vida y reaparece en el último checkpoint
      if (this.lives > 1) {
        this.lives--;
        window.soundFX.playHurt();
        game.floatingTexts.push(new FloatingText('-1 VIDA', this.x, level.pixelHeight - 80, '#ff5252'));
        const respawn = level.getSafeRespawn(this.x);
        this.resetPosition(respawn.x, respawn.y);
      } else {
        this.die(game);
      }
    }

    // 10. Update state & animation frame
    if (!this.onGround) {
      this.state = this.vy < 0 ? 'jump' : 'fall';
    } else if (Math.abs(this.vx) > 0.4) {
      this.state = 'run';
      this.animFrame += Math.abs(this.vx) * 0.06;
    } else {
      this.state = 'idle';
      this.animFrame = 0;
    }
  }

  handleHorizontalCollision(level) {
    // 6px from top, 8px from bottom so ground floor never traps the player's feet
    const checkTop = this.y + 6;
    const checkBottom = this.y + this.height - 8;

    if (this.vx > 0) {
      const rightX = this.x + this.width;
      if (level.isSolid(rightX, checkTop) || level.isSolid(rightX, checkBottom)) {
        this.x = Math.floor(rightX / 32) * 32 - this.width;
        this.vx = 0;
      }
    } else if (this.vx < 0) {
      const leftX = this.x;
      if (level.isSolid(leftX, checkTop) || level.isSolid(leftX, checkBottom)) {
        this.x = Math.floor(leftX / 32 + 1) * 32;
        this.vx = 0;
      }
    }
  }

  handleVerticalCollision(level, game) {
    // 1. Upward head bump (hitting blocks from below)
    if (this.vy < 0) {
      const headY = this.y;
      const leftHeadX = this.x + 6;
      const rightHeadX = this.x + this.width - 6;

      const hitBlock = level.getBlockAt(leftHeadX, headY) || level.getBlockAt(rightHeadX, headY);
      if (hitBlock) {
        this.y = (Math.floor(headY / 32) + 1) * 32;
        this.vy = 0;
        hitBlock.bump(game);
      } else if (level.isSolid(leftHeadX, headY) || level.isSolid(rightHeadX, headY)) {
        this.y = (Math.floor(headY / 32) + 1) * 32;
        this.vy = 0;
        if (window.soundFX) window.soundFX.playBump();
      }
    }

    // 2. Downward landing on platforms / blocks / ground
    if (this.vy >= 0) {
      const feetY = this.y + this.height;
      const leftFootX = this.x + 6;
      const rightFootX = this.x + this.width - 6;

      if (level.isSolid(leftFootX, feetY) || level.isSolid(rightFootX, feetY)) {
        this.y = Math.floor(feetY / 32) * 32 - this.height;
        this.vy = 0;
        this.onGround = true;
      }
    }
  }

  updateGoalSequence(level, game) {
    this.goalTimer++;

    // Step 0: Slide down flagpole
    if (this.goalAnimationStep === 0) {
      this.state = 'victory';
      level.flagProgress = Math.min(1, level.flagProgress + 0.03);
      this.y += 3.5;
      if (this.y >= level.flagPole.y + level.flagPole.height - this.height - 16) {
        this.y = level.flagPole.y + level.flagPole.height - this.height - 16;
        this.goalAnimationStep = 1;
        this.goalTimer = 0;
      }
    }
    // Step 1: Hop off pole and walk right towards castle
    else if (this.goalAnimationStep === 1) {
      this.facingRight = true;
      this.state = 'run';
      this.animFrame += 0.2;
      this.x += 2.2;

      // Drop to ground level
      this.y += 2;
      const feetY = this.y + this.height;
      if (level.isSolid(this.x + 10, feetY)) {
        this.y = Math.floor(feetY / 32) * 32 - this.height;
      }

      // Reached castle door
      if (this.x >= level.castle.x + level.castle.width / 2 - 10) {
        this.goalAnimationStep = 2;
        this.goalTimer = 0;
      }
    }
    // Step 2: Disappear into castle and trigger Level Complete screen
    else if (this.goalAnimationStep === 2) {
      this.state = 'idle';
      if (this.goalTimer > 60) {
        game.onLevelCompleted();
      }
    }
  }

  draw(ctx) {
    // If entering castle door, fade out
    if (this.goalAnimationStep === 2) return;

    if (window.spriteRenderer && typeof window.spriteRenderer.drawPlayer === 'function') {
      window.spriteRenderer.drawPlayer(
        ctx,
        this.x,
        this.y,
        this.width,
        this.height,
        this.state,
        this.animFrame,
        this.facingRight,
        this.invulnerable
      );
    } else {
      // Fallback
      ctx.save();
      ctx.font = 'bold 9px "Press Start 2P", monospace, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 3.5;
      ctx.strokeText('Geane', this.x + this.width / 2, this.y - 8);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('Geane', this.x + this.width / 2, this.y - 8);

      ctx.fillStyle = '#e91e63';
      ctx.fillRect(this.x, this.y, this.width, this.height);
      ctx.restore();
    }
  }
}

// Explicit global exports for multi-file browser script loading
if (typeof window !== 'undefined') {
  window.Particle = Particle;
  window.FloatingText = FloatingText;
  window.PoppingCoin = PoppingCoin;
  window.Block = Block;
  window.Coin = Coin;
  window.Enemy = Enemy;
  window.Player = Player;
}
if (typeof globalThis !== 'undefined') {
  globalThis.Particle = Particle;
  globalThis.FloatingText = FloatingText;
  globalThis.PoppingCoin = PoppingCoin;
  globalThis.Block = Block;
  globalThis.Coin = Coin;
  globalThis.Enemy = Enemy;
  globalThis.Player = Player;
}
