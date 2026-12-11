// levels.js - Geane Aventuras - 60 niveles completos (30 easy + 30 hard)

class Level {
  constructor(levelNumber, difficulty) {
    this.levelNumber = levelNumber;
    this.difficulty = difficulty;
    this.tileSize = 32;
    this.pixelWidth = 3200;
    this.pixelHeight = 480;
    this.bgColor = '#5c94fc';
    this.theme = 1;
    this.name = 'Nivel';
    this.tiles = [];
    this.blocks = [];
    this.coins = [];
    this.enemies = [];
    this.pipes = [];
    this.clouds = [];
    this.hills = [];
    this.spikes = [];
    this.flagPole = null;
    this.flagProgress = 0;
    this.castle = null;
    this.checkpoints = [];
    this.lastCheckpoint = null;
    this.groundY = 416;

    // Decoración temática
    this.stars = [];
    this.snowflakes = [];
    this.lavaBubbles = [];
    this.sandDunes = [];

    this.buildLevel();
  }

  buildLevel() {
    if (this.difficulty === 'easy') {
      this.buildEasyLevel(this.levelNumber);
    } else {
      this.buildHardLevel(this.levelNumber);
    }
    // Reubica banderas, monedas y enemigos que hayan quedado dentro de
    // tuberías, bloques o pinchos (o sobre un hueco sin suelo).
    this.sanitizePlacements();
  }

  // ─── HELPERS ──────────────────────────────────────────────────────────────

  addGroundSegment(x1, x2, y, height) {
    const ts = this.tileSize;
    for (let x = x1; x < x2; x += ts) {
      for (let row = y; row < y + height; row += ts) {
        this.tiles.push({ x, y: row, w: ts, h: ts, type: 'ground', theme: this.theme });
      }
    }
  }

  addBlock(x, y, type) {
    // Instancia real de Block para que game.js pueda llamar update()/bump()
    // y el jugador pueda golpearlos desde abajo.
    const content = type === 'question' ? 'coin' : 'empty';
    this.blocks.push(new Block(x, y, this.tileSize, type, content));
  }

  addPipe(x, groundY, height, hasPiranha) {
    const pipe = { x, y: groundY - height, w: 48, h: height, hasPiranha: !!hasPiranha, piranhaTimer: 0, piranhaOut: false };
    this.pipes.push(pipe);
    // solid tiles for pipe
    const ts = this.tileSize;
    for (let row = groundY - height; row < groundY; row += ts) {
      this.tiles.push({ x, y: row, w: 48, h: ts, type: 'pipe', theme: this.theme });
    }
  }

  addPiranha(pipeIndex) {
    if (this.pipes[pipeIndex]) this.pipes[pipeIndex].hasPiranha = true;
  }

  addEnemy(x, y, speed, type) {
    // Instancia real de Enemy: se mueve, colisiona y se puede pisar.
    this.enemies.push(new Enemy(x, y, 32, 32, type || 'goomba', speed || 1));
  }

  addCoinRow(x1, x2, y) {
    for (let x = x1; x < x2; x += this.tileSize) {
      this.coins.push(new Coin(x, y, 16));
    }
  }

  addCoinArc(cx, baseY, count, spread) {
    for (let i = 0; i < count; i++) {
      const t = (i / (count - 1)) * Math.PI;
      const x = cx - (spread / 2) + (i / (count - 1)) * spread;
      const y = baseY - Math.sin(t) * 60;
      this.coins.push(new Coin(x, y, 16));
    }
  }

  addStaircase(startX, groundY, steps, ascending) {
    const ts = this.tileSize;
    for (let i = 0; i < steps; i++) {
      const col = ascending ? i : (steps - 1 - i);
      for (let row = 0; row <= col; row++) {
        this.tiles.push({ x: startX + i * ts, y: groundY - (col + 1) * ts, w: ts, h: ts, type: 'brick', theme: this.theme });
      }
    }
  }

  addSpike(x, y) {
    this.spikes.push({ x, y, w: this.tileSize, h: this.tileSize });
  }

  _initStars() {
    this.stars = [];
    for (let i = 0; i < 80; i++) {
      this.stars.push({ x: Math.random() * this.pixelWidth, y: Math.random() * 300, r: Math.random() * 1.5 + 0.5, phase: Math.random() * Math.PI * 2 });
    }
  }

  _initSnowflakes() {
    this.snowflakes = [];
    for (let i = 0; i < 60; i++) {
      this.snowflakes.push({ x: Math.random() * this.pixelWidth, y: Math.random() * 420 });
    }
  }

  _initLavaBubbles() {
    this.lavaBubbles = [];
    for (let i = 0; i < 20; i++) {
      this.lavaBubbles.push({ x: Math.random() * this.pixelWidth, y: 450 + Math.random() * 20, phase: Math.random() * Math.PI * 2 });
    }
  }

  _addClouds(count) {
    for (let i = 0; i < count; i++) {
      this.clouds.push({ x: (i + 1) * (this.pixelWidth / (count + 1)), y: 40 + Math.random() * 80, w: 80 + Math.random() * 60 });
    }
  }

  _addHills(count) {
    for (let i = 0; i < count; i++) {
      this.hills.push({ x: (i + 0.5) * (this.pixelWidth / count), y: 380, r: 60 + Math.random() * 60 });
    }
  }

  _addCheckpoints(every) {
    for (let cx = every; cx < this.pixelWidth - 400; cx += every) {
      this.checkpoints.push({ x: cx, triggered: false });
    }
  }

  _setFlagAndCastle(groundY) {
    this.groundY = groundY;
    const flagX = this.pixelWidth - 350;
    this.flagPole = { x: flagX, y: groundY - 210, height: 210 };
    this.castle = { x: flagX + 90, y: groundY - 128, width: 140, height: 128 };
  }

  // ─── SANEAMIENTO DE COLOCACIONES ─────────────────────────────────────────
  // Evita que banderas, monedas o enemigos aparezcan superpuestos con
  // tuberías, bloques, pinchos o suelo, y que queden en zonas inalcanzables.

  _placementRects() {
    const rects = [];
    for (const t of this.tiles) rects.push({ x: t.x, y: t.y, w: t.w, h: t.h });
    for (const b of this.blocks) rects.push({ x: b.x, y: b.y, w: b.width, h: b.height });
    for (const p of this.pipes) rects.push({ x: p.x, y: p.y, w: p.w, h: p.h });
    for (const s of this.spikes) rects.push({ x: s.x, y: s.y, w: s.w, h: s.h });
    return rects;
  }

  _rectOverlaps(r, o, margin) {
    return r.x < o.x + o.w + margin && r.x + r.w + margin > o.x &&
           r.y < o.y + o.h + margin && r.y + r.h + margin > o.y;
  }

  _rectIsFree(r, rects, margin = 2) {
    for (const o of rects) {
      if (this._rectOverlaps(r, o, margin)) return false;
    }
    return true;
  }

  // ¿Hay una superficie sólida debajo de (x, y) a una profundidad alcanzable?
  _hasSurfaceBelow(x, y, maxDepth, rects) {
    const list = rects || this._placementRects();
    for (const r of list) {
      if (x >= r.x && x < r.x + r.w && r.y >= y && r.y - y <= maxDepth) return true;
    }
    return false;
  }

  _sanitizeCoins(rects) {
    const groundY = this.groundY || 416;
    const maxJump = 250;
    for (const coin of this.coins) {
      const r = { x: coin.x, y: coin.y, w: coin.width, h: coin.height };
      const ok = this._rectIsFree(r, rects) &&
                 this._hasSurfaceBelow(coin.x + coin.width / 2, coin.y + coin.height, maxJump, rects);
      if (ok) continue;

      let placed = false;
      for (let d = 32; d <= 512 && !placed; d += 32) {
        for (const dir of [1, -1]) {
          for (const dy of [0, -32, -64, 32, -96, -128]) {
            const x = coin.x + d * dir;
            const y = coin.y + dy;
            if (x < 8 || x + coin.width > this.pixelWidth - 8) continue;
            if (y < 24 || y > groundY - 24) continue;
            const cand = { x, y, w: coin.width, h: coin.height };
            if (!this._rectIsFree(cand, rects)) continue;
            if (!this._hasSurfaceBelow(x + coin.width / 2, y + coin.height, maxJump, rects)) continue;
            coin.x = x;
            coin.y = y;
            placed = true;
            break;
          }
          if (placed) break;
        }
      }
      // Si no hubo hueco seguro, se oculta en lugar de dejar una moneda inalcanzable.
      if (!placed) coin.collected = true;
    }
  }

  _sanitizeEnemies(rects) {
    const groundY = this.groundY || 416;
    for (const enemy of this.enemies) {
      const r = { x: enemy.x, y: enemy.y, w: enemy.width, h: enemy.height };
      const feetOk = this.isSolid(enemy.x + enemy.width / 2, enemy.y + enemy.height + 2);
      if (this._rectIsFree(r, rects, 0) && feetOk) continue;

      let placed = false;
      for (let d = 32; d <= 800 && !placed; d += 32) {
        for (const dir of [1, -1]) {
          const x = enemy.x + d * dir;
          if (x < 32 || x + enemy.width > this.pixelWidth - 32) continue;
          const y = groundY - enemy.height;
          const cand = { x, y, w: enemy.width, h: enemy.height };
          if (!this._rectIsFree(cand, rects, 0)) continue;
          if (!this.isSolid(x + enemy.width / 2, groundY + 2)) continue;
          enemy.x = x;
          enemy.y = y;
          placed = true;
          break;
        }
      }
      if (!placed) {
        // Barrido de respaldo por todo el nivel.
        for (let x = 64; x < this.pixelWidth - 64; x += 32) {
          const y = groundY - enemy.height;
          const cand = { x, y, w: enemy.width, h: enemy.height };
          if (this._rectIsFree(cand, rects, 0) && this.isSolid(x + enemy.width / 2, groundY + 2)) {
            enemy.x = x;
            enemy.y = y;
            placed = true;
            break;
          }
        }
      }
      if (!placed) enemy.isAlive = false;
    }
  }

  _sanitizeFlag(rects) {
    if (!this.flagPole || !this.castle) return;
    const groundY = this.groundY || 416;

    const fits = (fx) => {
      if (fx < 64 || fx + 230 > this.pixelWidth - 16) return false;
      const pole = { x: fx - 12, y: groundY - 210, w: 52, h: 210 };
      const castle = { x: fx + 90, y: groundY - 128, w: 140, h: 128 };
      if (!this._rectIsFree(pole, rects, 0) || !this._rectIsFree(castle, rects, 0)) return false;
      // La base de la bandera y el castillo deben apoyarse en suelo firme.
      if (!this.isSolid(fx + 3, groundY + 4)) return false;
      if (!this.isSolid(fx + 160, groundY + 4)) return false;
      return true;
    };

    if (fits(this.flagPole.x)) return;
    for (let fx = this.pixelWidth - 350; fx >= 200; fx -= 32) {
      if (fits(fx)) {
        this.flagPole.x = fx;
        this.castle.x = fx + 90;
        return;
      }
    }
  }

  sanitizePlacements() {
    const rects = this._placementRects();
    this._sanitizeFlag(rects);
    // La bandera y el castillo ya reubicados también cuentan como ocupados.
    if (this.flagPole) rects.push({ x: this.flagPole.x - 12, y: this.flagPole.y, w: 52, h: this.flagPole.height });
    if (this.castle) rects.push({ x: this.castle.x, y: this.castle.y, w: this.castle.width, h: this.castle.height });
    this._sanitizeCoins(rects);
    this._sanitizeEnemies(rects);
  }

  // ─── SOLID CHECK ──────────────────────────────────────────────────────────

  isSolid(x, y) {
    for (const t of this.tiles) {
      if (x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h) return true;
    }
    for (const b of this.blocks) {
      if (b.visible !== false && !b.isDestroyed && x >= b.x && x < b.x + b.width && y >= b.y && y < b.y + b.height) return true;
    }
    for (const p of this.pipes) {
      if (x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h) return true;
    }
    return false;
  }

  getBlockAt(x, y) {
    for (const b of this.blocks) {
      if (b.visible !== false && !b.isDestroyed && x >= b.x && x < b.x + b.width && y >= b.y && y < b.y + b.height) return b;
    }
    return null;
  }

  getSafeRespawn(x) {
    const groundY = this.groundY || 416;
    // Si el jugador activó un checkpoint, reaparece ahí (buscando suelo firme).
    let sx = this.lastCheckpoint ? this.lastCheckpoint.x : Math.max(100, x - 300);
    for (let attempt = 0; attempt < 20; attempt++) {
      for (const t of this.tiles) {
        if (sx >= t.x && sx < t.x + t.w && t.y >= groundY - 32 && t.y <= groundY + 32) {
          return { x: sx, y: groundY - 48 };
        }
      }
      sx -= 50;
      if (sx < 100) sx = 100;
    }
    return { x: 100, y: groundY - 48 };
  }

  // Activa los checkpoints superados por el jugador.
  // Devuelve el checkpoint recién activado (o null).
  updateCheckpoints(playerX) {
    let newlyTriggered = null;
    for (const cp of this.checkpoints) {
      if (!cp.triggered && playerX >= cp.x) {
        cp.triggered = true;
        newlyTriggered = cp;
      }
    }
    if (newlyTriggered) this.lastCheckpoint = newlyTriggered;
    return newlyTriggered;
  }

  // ─── DRAW ─────────────────────────────────────────────────────────────────

  draw(ctx, cameraX, canvasWidth, canvasHeight) {
    const t = this.theme;
    const sr = window.spriteRenderer;

    // 1) FONDO en espacio de pantalla.
    // Game.render ya trasladó el contexto por -cameraX; lo cancelamos aquí
    // para dibujar fondo y parallax en coordenadas de pantalla.
    ctx.save();
    ctx.translate(Math.floor(cameraX), 0);

    ctx.fillStyle = this.bgColor;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    if (t === 1) this._drawPradera(ctx, cameraX, canvasWidth, canvasHeight);
    else if (t === 2) this._drawCaverna(ctx, cameraX, canvasWidth, canvasHeight);
    else if (t === 3) this._drawVolcan(ctx, cameraX, canvasWidth, canvasHeight);
    else if (t === 4) this._drawDesierto(ctx, cameraX, canvasWidth, canvasHeight);
    else if (t === 5) this._drawNieve(ctx, cameraX, canvasWidth, canvasHeight);
    else if (t === 6) this._drawNoche(ctx, cameraX, canvasWidth, canvasHeight);

    ctx.restore();

    // 2) MUNDO en coordenadas de mundo (el contexto sigue trasladado por -cameraX).
    const inView = (x, w) => x + w >= cameraX && x <= cameraX + canvasWidth;

    // Tiles
    for (const tile of this.tiles) {
      if (tile.type === 'pipe') continue; // las tuberías se dibujan aparte
      if (!inView(tile.x, tile.w)) continue;
      if (tile.type === 'brick') {
        sr.drawBrickBlock(ctx, tile.x, tile.y, tile.w, 0, this.theme);
      } else {
        sr.drawGround(ctx, tile.x, tile.y, tile.w, tile.h, tile.theme || this.theme);
      }
    }

    // Pipes
    for (const pipe of this.pipes) {
      if (!inView(pipe.x, pipe.w)) continue;
      sr.drawPipe(ctx, pipe.x, pipe.y, pipe.w, pipe.h);
    }

    // Spikes
    for (const sp of this.spikes) {
      if (!inView(sp.x, sp.w)) continue;
      ctx.fillStyle = '#b0bec5';
      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y + sp.h);
      ctx.lineTo(sp.x + sp.w / 2, sp.y);
      ctx.lineTo(sp.x + sp.w, sp.y + sp.h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#eceff1';
      ctx.beginPath();
      ctx.moveTo(sp.x + sp.w / 2, sp.y);
      ctx.lineTo(sp.x + sp.w / 2 + 4, sp.y + sp.h);
      ctx.lineTo(sp.x + sp.w / 2 - 4, sp.y + sp.h);
      ctx.closePath();
      ctx.fill();
    }

    // Blocks
    for (const block of this.blocks) {
      if (block.visible === false) continue;
      if (!inView(block.x, block.width)) continue;
      block.draw(ctx, this.theme);
    }

    // Coins
    for (const coin of this.coins) {
      if (coin.collected) continue;
      if (!inView(coin.x, coin.width)) continue;
      coin.draw(ctx);
    }

    // Enemies
    for (const enemy of this.enemies) {
      if (!enemy.isAlive) continue;
      if (!inView(enemy.x, enemy.width)) continue;
      enemy.draw(ctx);
    }

    // Checkpoints (amarillo = pendiente, verde = activado)
    for (const cp of this.checkpoints) {
      if (!inView(cp.x, 26)) continue;
      const topY = this.groundY - 90;
      ctx.strokeStyle = cp.triggered ? '#69f0ae' : '#ffd54f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cp.x, topY);
      ctx.lineTo(cp.x, this.groundY);
      ctx.stroke();
      ctx.fillStyle = cp.triggered ? '#00c853' : '#ffd54f';
      ctx.beginPath();
      ctx.moveTo(cp.x, topY);
      ctx.lineTo(cp.x + 26, topY + 8);
      ctx.lineTo(cp.x, topY + 16);
      ctx.closePath();
      ctx.fill();
    }

    // Flag pole (meta)
    if (this.flagPole && inView(this.flagPole.x, 40)) {
      const fp = this.flagPole;
      sr.drawFlagPole(ctx, fp.x, fp.y, fp.height, this.flagProgress);
    }

    // Castle
    if (this.castle && inView(this.castle.x, this.castle.width)) {
      const c = this.castle;
      sr.drawCastle(ctx, c.x, c.y, c.width, c.height);
    }
  }

  _drawPradera(ctx, cameraX, cw, ch) {
    // Sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, '#4080f0');
    grad.addColorStop(1, '#80b8ff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);
    // Clouds
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const cloud of this.clouds) {
      const sx = cloud.x - cameraX * 0.5;
      ctx.beginPath();
      ctx.ellipse(sx, cloud.y, cloud.w, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(sx - cloud.w * 0.4, cloud.y + 8, cloud.w * 0.6, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(sx + cloud.w * 0.4, cloud.y + 6, cloud.w * 0.5, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Hills
    ctx.fillStyle = '#3a9a3a';
    for (const hill of this.hills) {
      const sx = hill.x - cameraX * 0.3;
      ctx.beginPath();
      ctx.arc(sx, hill.y, hill.r, Math.PI, 0);
      ctx.fill();
    }
  }

  _drawCaverna(ctx, cameraX, cw, ch) {
    ctx.fillStyle = '#0a1128';
    ctx.fillRect(0, 0, cw, ch);
    // Stalactites at top
    ctx.fillStyle = '#1a2050';
    for (let i = 0; i < 20; i++) {
      const sx = (i * 160 - (cameraX * 0.4) % 160);
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx + 20, 0);
      ctx.lineTo(sx + 10, 40 + Math.sin(i * 1.3) * 20);
      ctx.closePath();
      ctx.fill();
    }
    // Crystal glow
    ctx.fillStyle = 'rgba(40,80,200,0.1)';
    ctx.fillRect(0, 350, cw, ch);
  }

  _drawVolcan(ctx, cameraX, cw, ch) {
    const grad = ctx.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, '#230909');
    grad.addColorStop(0.7, '#4a0a0a');
    grad.addColorStop(1, '#ff4400');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);
    // Lava glow at bottom
    ctx.fillStyle = 'rgba(255,80,0,0.3)';
    ctx.fillRect(0, ch - 60, cw, 60);
    // Embers
    for (let i = 0; i < 15; i++) {
      const ex = (i * 200 - (cameraX * 0.6) % (this.pixelWidth + 200)) % cw;
      const ey = ch - 30 - Math.abs(Math.sin(i * 0.7 + Date.now() * 0.001)) * 60;
      ctx.fillStyle = `rgba(255,${100 + i * 10},0,0.7)`;
      ctx.beginPath();
      ctx.arc(ex, ey, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawDesierto(ctx, cameraX, cw, ch) {
    const grad = ctx.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, '#e8c97a');
    grad.addColorStop(0.5, '#f0a830');
    grad.addColorStop(1, '#c8973a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);
    // Sun
    ctx.fillStyle = '#fff8c0';
    ctx.beginPath();
    ctx.arc(cw * 0.8, 60, 35, 0, Math.PI * 2);
    ctx.fill();
    // Sand dunes
    ctx.fillStyle = '#d8b060';
    for (let i = 0; i < 8; i++) {
      const sx = (i * 500 - (cameraX * 0.3) % 500) % (cw + 200) - 100;
      ctx.beginPath();
      ctx.ellipse(sx, 400, 180, 50, 0, Math.PI, 0);
      ctx.fill();
    }
  }

  _drawNieve(ctx, cameraX, cw, ch) {
    const grad = ctx.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, '#b8d4f0');
    grad.addColorStop(1, '#d8ecff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);
    // Snowflakes
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (const sf of this.snowflakes) {
      const sx = sf.x - cameraX * 0.4;
      if (sx > -5 && sx < cw + 5) {
        ctx.fillRect(sx, sf.y, 4, 4);
      }
    }
    // Ice shimmer at ground
    ctx.fillStyle = 'rgba(200,230,255,0.3)';
    ctx.fillRect(0, 390, cw, ch);
  }

  _drawNoche(ctx, cameraX, cw, ch) {
    const grad = ctx.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, '#050a1a');
    grad.addColorStop(1, '#0a1535');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);
    // Stars
    for (const star of this.stars) {
      const sx = star.x - cameraX * 0.1;
      if (sx > -5 && sx < cw + 5) {
        const alpha = 0.6 + 0.4 * Math.sin(star.phase + Date.now() * 0.001);
        ctx.fillStyle = `rgba(255,255,255,${alpha})`;
        ctx.beginPath();
        ctx.arc(sx % cw, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Moon
    ctx.fillStyle = 'rgba(255,255,220,0.9)';
    ctx.beginPath();
    ctx.arc(cw * 0.15, 70, 28, 0, Math.PI * 2);
    ctx.fill();
  }

  // ─── EASY LEVELS ──────────────────────────────────────────────────────────

  buildEasyLevel(n) {
    const groundY = 416;
    const ts = this.tileSize;
    const spd = 0.9 + n * 0.04;

    // Bioma assignment
    if (n <= 5) {
      this.theme = 1; this.bgColor = '#5c94fc';
    } else if (n <= 10) {
      this.theme = 2; this.bgColor = '#0a1128';
    } else if (n <= 15) {
      this.theme = 4; this.bgColor = '#e8c97a';
    } else if (n <= 20) {
      this.theme = 5; this.bgColor = '#b8d4f0';
    } else if (n <= 25) {
      this.theme = 6; this.bgColor = '#050a1a';
    } else {
      this.theme = 3; this.bgColor = '#230909';
    }

    switch (n) {

      case 1: {
        this.name = 'Mundo 1-1: Valle Soleado';
        this.pixelWidth = 3200;
        this._addClouds(5); this._addHills(4);
        this.addGroundSegment(0, 2800, groundY, 64);
        this.addGroundSegment(2900, 3200, groundY, 64);
        this.addPipe(600, groundY, 64, false);
        this.addPipe(1200, groundY, 80, false);
        this.addBlock(400, groundY - 128, 'question');
        this.addBlock(432, groundY - 128, 'brick');
        this.addBlock(464, groundY - 128, 'question');
        this.addBlock(900, groundY - 160, 'question');
        this.addCoinRow(500, 700, groundY - 64);
        this.addEnemy(700, groundY - 32, spd, 'goomba');
        this.addEnemy(1400, groundY - 32, spd, 'goomba');
        this.addEnemy(1800, groundY - 32, spd, 'goomba');
        this.addStaircase(2600, groundY, 4, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 2: {
        this.name = 'Mundo 1-2: Colinas Verdes';
        this.pixelWidth = 3300;
        this._addClouds(6); this._addHills(5);
        this.addGroundSegment(0, 1500, groundY, 64);
        this.addGroundSegment(1600, 2200, groundY, 64);
        this.addGroundSegment(2300, 3300, groundY, 64);
        this.addPipe(700, groundY, 80, false);
        this.addPipe(1800, groundY, 64, false);
        this.addBlock(300, groundY - 128, 'question');
        this.addBlock(600, groundY - 160, 'question');
        this.addBlock(1200, groundY - 128, 'brick');
        this.addBlock(1232, groundY - 128, 'brick');
        this.addBlock(1264, groundY - 128, 'question');
        this.addCoinArc(900, groundY - 100, 7, 180);
        this.addCoinRow(2000, 2200, groundY - 64);
        this.addEnemy(500, groundY - 32, spd, 'goomba');
        this.addEnemy(1100, groundY - 32, spd, 'goomba');
        this.addEnemy(1900, groundY - 32, spd, 'goomba');
        this.addEnemy(2500, groundY - 32, spd, 'goomba');
        this.addStaircase(3000, groundY, 5, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 3: {
        this.name = 'Mundo 1-3: Praderas con Gaps';
        this.pixelWidth = 3300;
        this._addClouds(5); this._addHills(4);
        this.addGroundSegment(0, 1200, groundY, 64);
        this.addGroundSegment(1300, 2000, groundY, 64);
        this.addGroundSegment(2100, 3300, groundY, 64);
        this.addPipe(500, groundY, 64, false);
        this.addPipe(900, groundY, 96, false);
        this.addPipe(1600, groundY, 80, false);
        this.addBlock(400, groundY - 128, 'question');
        this.addBlock(700, groundY - 192, 'question');
        this.addBlock(1400, groundY - 128, 'brick');
        this.addBlock(1432, groundY - 128, 'question');
        this.addBlock(1464, groundY - 128, 'brick');
        this.addBlock(2000, groundY - 128, 'question');
        this.addCoinRow(300, 500, groundY - 64);
        this.addCoinArc(1500, groundY - 80, 9, 220);
        this.addEnemy(600, groundY - 32, spd, 'goomba');
        this.addEnemy(1100, groundY - 32, spd, 'goomba');
        this.addEnemy(1700, groundY - 32, spd, 'goomba');
        this.addEnemy(2200, groundY - 32, spd, 'koopa');
        this.addStaircase(3000, groundY, 5, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 4: {
        this.name = 'Mundo 1-4: Laderas Floridas';
        this.pixelWidth = 3400;
        this._addClouds(6); this._addHills(5);
        this.addGroundSegment(0, 1000, groundY, 64);
        this.addGroundSegment(1100, 1900, groundY, 64);
        this.addGroundSegment(2000, 2700, groundY, 64);
        this.addGroundSegment(2800, 3400, groundY, 64);
        this.addPipe(600, groundY, 96, false);
        this.addPipe(1500, groundY, 80, false);
        this.addPipe(2300, groundY, 64, false);
        this.addBlock(300, groundY - 128, 'question');
        this.addBlock(800, groundY - 192, 'brick');
        this.addBlock(832, groundY - 192, 'question');
        this.addBlock(864, groundY - 192, 'brick');
        this.addBlock(1300, groundY - 128, 'question');
        this.addBlock(2100, groundY - 160, 'question');
        this.addCoinRow(400, 600, groundY - 64);
        this.addCoinArc(1700, groundY - 90, 8, 200);
        this.addCoinRow(2200, 2500, groundY - 64);
        this.addEnemy(700, groundY - 32, spd, 'goomba');
        this.addEnemy(1200, groundY - 32, spd, 'goomba');
        this.addEnemy(1600, groundY - 32, spd, 'koopa');
        this.addEnemy(2200, groundY - 32, spd, 'goomba');
        this.addEnemy(2600, groundY - 32, spd, 'goomba');
        this.addStaircase(3100, groundY, 5, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 5: {
        this.name = 'Mundo 1-5: Fin de Pradera';
        this.pixelWidth = 3500;
        this._addClouds(7); this._addHills(6);
        this.addGroundSegment(0, 900, groundY, 64);
        this.addGroundSegment(1000, 1700, groundY, 64);
        this.addGroundSegment(1800, 2600, groundY, 64);
        this.addGroundSegment(2700, 3500, groundY, 64);
        this.addPipe(500, groundY, 96, false);
        this.addPipe(1300, groundY, 128, true);
        this.addPipe(2100, groundY, 96, false);
        this.addPipe(2700, groundY, 80, false);
        this.addBlock(300, groundY - 128, 'question');
        this.addBlock(600, groundY - 192, 'brick');
        this.addBlock(640, groundY - 192, 'brick');
        this.addBlock(680, groundY - 192, 'question');
        this.addBlock(1100, groundY - 128, 'question');
        this.addBlock(1900, groundY - 160, 'brick');
        this.addBlock(1940, groundY - 160, 'question');
        this.addBlock(1980, groundY - 160, 'brick');
        this.addBlock(2500, groundY - 128, 'question');
        this.addCoinArc(800, groundY - 100, 9, 220);
        this.addCoinArc(2000, groundY - 90, 8, 200);
        this.addEnemy(600, groundY - 32, spd, 'goomba');
        this.addEnemy(900, groundY - 32, spd, 'koopa');
        this.addEnemy(1500, groundY - 32, spd, 'goomba');
        this.addEnemy(1900, groundY - 32, spd, 'goomba');
        this.addEnemy(2300, groundY - 32, spd, 'koopa');
        this.addEnemy(2900, groundY - 32, spd, 'goomba');
        this.addStaircase(3200, groundY, 6, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 6: {
        this.name = 'Mundo 2-1: Entrada a la Caverna';
        this.pixelWidth = 3400;
        this.addGroundSegment(0, 1200, groundY, 64);
        this.addGroundSegment(1300, 2200, groundY, 64);
        this.addGroundSegment(2300, 3400, groundY, 64);
        // Ceiling tiles caverna style
        this.addGroundSegment(0, 3400, 0, 32);
        this.addPipe(600, groundY, 80, false);
        this.addPipe(1700, groundY, 96, true);
        this.addPipe(2600, groundY, 80, false);
        this.addBlock(400, groundY - 160, 'question');
        this.addBlock(800, groundY - 160, 'brick');
        this.addBlock(840, groundY - 160, 'question');
        this.addBlock(1400, groundY - 128, 'question');
        this.addBlock(2000, groundY - 160, 'brick');
        this.addBlock(2040, groundY - 160, 'brick');
        this.addBlock(2500, groundY - 128, 'question');
        this.addCoinRow(300, 600, groundY - 64);
        this.addCoinArc(1600, groundY - 90, 7, 180);
        this.addEnemy(700, groundY - 32, spd, 'goomba');
        this.addEnemy(1100, groundY - 32, spd, 'koopa');
        this.addEnemy(1800, groundY - 32, spd, 'goomba');
        this.addEnemy(2400, groundY - 32, spd, 'koopa');
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 7: {
        this.name = 'Mundo 2-2: Cristales Azules';
        this.pixelWidth = 3400;
        this.addGroundSegment(0, 1100, groundY, 64);
        this.addGroundSegment(1200, 2000, groundY, 64);
        this.addGroundSegment(2200, 3400, groundY, 64);
        this.addGroundSegment(0, 3400, 0, 32);
        // Floating platforms
        for (let fx = 400; fx < 2800; fx += 500) {
          this.addGroundSegment(fx, fx + 160, groundY - 128, 32);
        }
        this.addPipe(700, groundY, 96, true);
        this.addPipe(1600, groundY, 80, false);
        this.addPipe(2800, groundY, 96, true);
        this.addBlock(300, groundY - 160, 'question');
        this.addBlock(500, groundY - 192, 'brick');
        this.addBlock(1300, groundY - 160, 'question');
        this.addBlock(2000, groundY - 160, 'brick');
        this.addBlock(2040, groundY - 160, 'question');
        this.addCoinRow(500, 800, groundY - 64);
        this.addCoinArc(1700, groundY - 100, 9, 230);
        this.addEnemy(600, groundY - 32, spd, 'goomba');
        this.addEnemy(900, groundY - 32, spd, 'koopa');
        this.addEnemy(1400, groundY - 32, spd, 'goomba');
        this.addEnemy(1800, groundY - 32, spd, 'goomba');
        this.addEnemy(2500, groundY - 32, spd, 'koopa');
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 8: {
        this.name = 'Mundo 2-3: Pasaje Oscuro';
        this.pixelWidth = 3500;
        this.addGroundSegment(0, 1000, groundY, 64);
        this.addGroundSegment(1100, 1800, groundY, 64);
        this.addGroundSegment(2000, 2700, groundY, 64);
        this.addGroundSegment(2800, 3500, groundY, 64);
        this.addGroundSegment(0, 3500, 0, 32);
        this.addPipe(600, groundY, 96, true);
        this.addPipe(1500, groundY, 112, true);
        this.addPipe(2400, groundY, 80, false);
        this.addBlock(400, groundY - 128, 'question');
        this.addBlock(700, groundY - 192, 'brick');
        this.addBlock(740, groundY - 192, 'brick');
        this.addBlock(780, groundY - 192, 'question');
        this.addBlock(1300, groundY - 128, 'question');
        this.addBlock(2100, groundY - 192, 'brick');
        this.addBlock(2300, groundY - 128, 'question');
        this.addCoinRow(300, 600, groundY - 64);
        this.addCoinArc(1600, groundY - 90, 8, 200);
        this.addCoinRow(2200, 2600, groundY - 64);
        this.addEnemy(500, groundY - 32, spd, 'goomba');
        this.addEnemy(900, groundY - 32, spd, 'koopa');
        this.addEnemy(1200, groundY - 32, spd, 'goomba');
        this.addEnemy(1600, groundY - 32, spd, 'goomba');
        this.addEnemy(2200, groundY - 32, spd, 'koopa');
        this.addEnemy(2900, groundY - 32, spd, 'goomba');
        this.addStaircase(3200, groundY, 5, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 9: {
        this.name = 'Mundo 2-4: Profundidades';
        this.pixelWidth = 3600;
        this.addGroundSegment(0, 900, groundY, 64);
        this.addGroundSegment(1050, 1800, groundY, 64);
        this.addGroundSegment(1950, 2700, groundY, 64);
        this.addGroundSegment(2850, 3600, groundY, 64);
        this.addGroundSegment(0, 3600, 0, 32);
        for (let fx = 300; fx < 3000; fx += 600) {
          this.addGroundSegment(fx, fx + 192, groundY - 160, 32);
        }
        this.addPipe(600, groundY, 96, true);
        this.addPipe(1400, groundY, 128, true);
        this.addPipe(2300, groundY, 96, true);
        this.addBlock(400, groundY - 160, 'question');
        this.addBlock(1200, groundY - 160, 'brick');
        this.addBlock(1240, groundY - 160, 'question');
        this.addBlock(2000, groundY - 192, 'brick');
        this.addBlock(2600, groundY - 128, 'question');
        this.addCoinArc(800, groundY - 100, 9, 220);
        this.addCoinArc(2100, groundY - 100, 9, 220);
        this.addEnemy(500, groundY - 32, spd, 'goomba');
        this.addEnemy(800, groundY - 32, spd, 'koopa');
        this.addEnemy(1100, groundY - 32, spd, 'goomba');
        this.addEnemy(1600, groundY - 32, spd, 'goomba');
        this.addEnemy(2000, groundY - 32, spd, 'koopa');
        this.addEnemy(2500, groundY - 32, spd, 'goomba');
        this.addEnemy(3000, groundY - 32, spd, 'goomba');
        this.addStaircase(3300, groundY, 6, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 10: {
        this.name = 'Mundo 2-5: Fin de Caverna';
        this.pixelWidth = 3700;
        this.addGroundSegment(0, 800, groundY, 64);
        this.addGroundSegment(950, 1700, groundY, 64);
        this.addGroundSegment(1850, 2600, groundY, 64);
        this.addGroundSegment(2750, 3700, groundY, 64);
        this.addGroundSegment(0, 3700, 0, 32);
        this.addPipe(500, groundY, 96, true);
        this.addPipe(1200, groundY, 128, true);
        this.addPipe(2100, groundY, 112, true);
        this.addPipe(3000, groundY, 96, false);
        this.addBlock(300, groundY - 160, 'question');
        this.addBlock(600, groundY - 192, 'brick');
        this.addBlock(640, groundY - 192, 'brick');
        this.addBlock(1000, groundY - 160, 'question');
        this.addBlock(1600, groundY - 192, 'brick');
        this.addBlock(1640, groundY - 192, 'question');
        this.addBlock(2200, groundY - 160, 'question');
        this.addBlock(2600, groundY - 128, 'brick');
        this.addCoinRow(400, 700, groundY - 64);
        this.addCoinArc(1500, groundY - 100, 9, 230);
        this.addCoinArc(2600, groundY - 90, 8, 200);
        for (let i = 0; i < 8; i++) {
          this.addEnemy(400 + i * 390, groundY - 32, spd, i % 3 === 0 ? 'koopa' : 'goomba');
        }
        this.addStaircase(3400, groundY, 7, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 11: {
        this.name = 'Mundo 3-1: Dunas de Arena';
        this.pixelWidth = 3400;
        this.addGroundSegment(0, 1300, groundY, 64);
        this.addGroundSegment(1400, 2300, groundY, 64);
        this.addGroundSegment(2400, 3400, groundY, 64);
        this.addPipe(600, groundY, 80, false);
        this.addPipe(1800, groundY, 96, false);
        this.addPipe(2900, groundY, 64, false);
        this.addBlock(400, groundY - 128, 'question');
        this.addBlock(900, groundY - 160, 'brick');
        this.addBlock(940, groundY - 160, 'question');
        this.addBlock(1500, groundY - 128, 'question');
        this.addBlock(2000, groundY - 160, 'brick');
        this.addBlock(2500, groundY - 128, 'question');
        this.addCoinRow(300, 600, groundY - 64);
        this.addCoinArc(1600, groundY - 90, 8, 200);
        this.addCoinRow(2600, 2900, groundY - 64);
        this.addEnemy(700, groundY - 32, spd, 'goomba');
        this.addEnemy(1100, groundY - 32, spd, 'goomba');
        this.addEnemy(1600, groundY - 32, spd, 'koopa');
        this.addEnemy(2100, groundY - 32, spd, 'goomba');
        this.addEnemy(2600, groundY - 32, spd, 'goomba');
        this.addStaircase(3100, groundY, 5, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 12: {
        this.name = 'Mundo 3-2: Calor del Desierto';
        this.pixelWidth = 3500;
        this.addGroundSegment(0, 1200, groundY, 64);
        this.addGroundSegment(1300, 2100, groundY, 64);
        this.addGroundSegment(2300, 3500, groundY, 64);
        // Dune platforms
        for (let fx = 500; fx < 3000; fx += 700) {
          this.addGroundSegment(fx, fx + 160, groundY - 128, 32);
        }
        this.addPipe(700, groundY, 96, false);
        this.addPipe(1600, groundY, 80, true);
        this.addPipe(2600, groundY, 96, false);
        this.addBlock(400, groundY - 160, 'question');
        this.addBlock(1000, groundY - 192, 'brick');
        this.addBlock(1040, groundY - 192, 'brick');
        this.addBlock(1400, groundY - 128, 'question');
        this.addBlock(2000, groundY - 192, 'question');
        this.addBlock(2500, groundY - 128, 'brick');
        this.addCoinArc(900, groundY - 100, 9, 220);
        this.addCoinArc(2200, groundY - 90, 8, 200);
        this.addEnemy(600, groundY - 32, spd, 'goomba');
        this.addEnemy(1000, groundY - 32, spd, 'koopa');
        this.addEnemy(1400, groundY - 32, spd, 'goomba');
        this.addEnemy(1800, groundY - 32, spd, 'goomba');
        this.addEnemy(2200, groundY - 32, spd, 'koopa');
        this.addEnemy(2900, groundY - 32, spd, 'goomba');
        this.addStaircase(3200, groundY, 5, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 13: {
        this.name = 'Mundo 3-3: Oasis Perdido';
        this.pixelWidth = 3500;
        this.addGroundSegment(0, 1100, groundY, 64);
        this.addGroundSegment(1250, 2050, groundY, 64);
        this.addGroundSegment(2200, 3000, groundY, 64);
        this.addGroundSegment(3100, 3500, groundY, 64);
        this.addPipe(600, groundY, 80, false);
        this.addPipe(1500, groundY, 96, true);
        this.addPipe(2600, groundY, 80, false);
        this.addBlock(300, groundY - 128, 'question');
        this.addBlock(700, groundY - 192, 'brick');
        this.addBlock(740, groundY - 192, 'question');
        this.addBlock(780, groundY - 192, 'brick');
        this.addBlock(1400, groundY - 160, 'question');
        this.addBlock(2000, groundY - 128, 'brick');
        this.addBlock(2300, groundY - 192, 'question');
        this.addBlock(2600, groundY - 128, 'brick');
        this.addCoinRow(400, 600, groundY - 64);
        this.addCoinArc(1200, groundY - 100, 9, 220);
        this.addCoinRow(2400, 2600, groundY - 64);
        this.addSpike(1120, groundY - 32);
        this.addSpike(1152, groundY - 32);
        for (let i = 0; i < 6; i++) {
          this.addEnemy(500 + i * 450, groundY - 32, spd, i % 2 === 0 ? 'goomba' : 'koopa');
        }
        this.addStaircase(3200, groundY, 5, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 14: {
        this.name = 'Mundo 3-4: Tormenta de Arena';
        this.pixelWidth = 3600;
        this.addGroundSegment(0, 1000, groundY, 64);
        this.addGroundSegment(1150, 2000, groundY, 64);
        this.addGroundSegment(2150, 2900, groundY, 64);
        this.addGroundSegment(3050, 3600, groundY, 64);
        // Floating dunes
        for (let fx = 300; fx < 3200; fx += 650) {
          this.addGroundSegment(fx, fx + 192, groundY - 160, 32);
        }
        this.addPipe(600, groundY, 96, true);
        this.addPipe(1600, groundY, 112, true);
        this.addPipe(2600, groundY, 96, false);
        this.addBlock(400, groundY - 160, 'question');
        this.addBlock(800, groundY - 224, 'brick');
        this.addBlock(840, groundY - 224, 'question');
        this.addBlock(1200, groundY - 160, 'question');
        this.addBlock(1900, groundY - 192, 'brick');
        this.addBlock(2300, groundY - 128, 'question');
        this.addBlock(2800, groundY - 160, 'brick');
        this.addCoinArc(1000, groundY - 90, 9, 230);
        this.addCoinArc(2500, groundY - 90, 8, 200);
        this.addSpike(1020, groundY - 32);
        this.addSpike(1052, groundY - 32);
        this.addSpike(1084, groundY - 32);
        for (let i = 0; i < 7; i++) {
          this.addEnemy(400 + i * 420, groundY - 32, spd, i % 3 === 0 ? 'koopa' : 'goomba');
        }
        this.addStaircase(3300, groundY, 6, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 15: {
        this.name = 'Mundo 3-5: Fin del Desierto';
        this.pixelWidth = 3700;
        this.addGroundSegment(0, 900, groundY, 64);
        this.addGroundSegment(1050, 1800, groundY, 64);
        this.addGroundSegment(2000, 2800, groundY, 64);
        this.addGroundSegment(2950, 3700, groundY, 64);
        // Mid platforms
        for (let fx = 400; fx < 3400; fx += 700) {
          this.addGroundSegment(fx, fx + 160, groundY - 160, 32);
        }
        this.addPipe(600, groundY, 80, true);
        this.addPipe(1300, groundY, 128, true);
        this.addPipe(2100, groundY, 112, true);
        this.addPipe(2600, groundY, 80, false);
        this.addBlock(300, groundY - 160, 'question');
        this.addBlock(700, groundY - 224, 'brick');
        this.addBlock(740, groundY - 224, 'brick');
        this.addBlock(780, groundY - 224, 'question');
        this.addBlock(1100, groundY - 160, 'question');
        this.addBlock(1600, groundY - 192, 'brick');
        this.addBlock(1640, groundY - 192, 'question');
        this.addBlock(2200, groundY - 160, 'brick');
        this.addBlock(2500, groundY - 128, 'question');
        this.addCoinRow(300, 600, groundY - 64);
        this.addCoinArc(1500, groundY - 100, 10, 240);
        this.addCoinArc(2600, groundY - 90, 8, 200);
        this.addSpike(900, groundY - 32);
        this.addSpike(932, groundY - 32);
        this.addSpike(1800, groundY - 32);
        this.addSpike(1832, groundY - 32);
        for (let i = 0; i < 7; i++) {
          this.addEnemy(400 + i * 450, groundY - 32, spd, i % 2 === 0 ? 'goomba' : 'koopa');
        }
        this.addStaircase(3400, groundY, 7, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 16: {
        this.name = 'Mundo 4-1: Cumbres Heladas';
        this._initSnowflakes();
        this.pixelWidth = 3400;
        this.addGroundSegment(0, 1300, groundY, 64);
        this.addGroundSegment(1400, 2200, groundY, 64);
        this.addGroundSegment(2300, 3400, groundY, 64);
        // Ice platforms
        for (let fx = 500; fx < 2800; fx += 600) {
          this.addGroundSegment(fx, fx + 160, groundY - 128, 32);
        }
        this.addPipe(700, groundY, 80, false);
        this.addPipe(1800, groundY, 96, true);
        this.addPipe(2700, groundY, 80, false);
        this.addBlock(400, groundY - 128, 'question');
        this.addBlock(800, groundY - 192, 'brick');
        this.addBlock(1200, groundY - 160, 'question');
        this.addBlock(1900, groundY - 128, 'brick');
        this.addBlock(2500, groundY - 160, 'question');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1600, groundY - 90, 9, 220);
        this.addEnemy(700, groundY - 32, spd, 'goomba');
        this.addEnemy(1200, groundY - 32, spd, 'koopa');
        this.addEnemy(1600, groundY - 32, spd, 'goomba');
        this.addEnemy(2000, groundY - 32, spd, 'goomba');
        this.addEnemy(2600, groundY - 32, spd, 'koopa');
        this.addStaircase(3100, groundY, 5, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 17: {
        this.name = 'Mundo 4-2: Glaciar Azul';
        this._initSnowflakes();
        this.pixelWidth = 3500;
        this.addGroundSegment(0, 1100, groundY, 64);
        this.addGroundSegment(1250, 2100, groundY, 64);
        this.addGroundSegment(2250, 3100, groundY, 64);
        this.addGroundSegment(3200, 3500, groundY, 64);
        for (let fx = 400; fx < 2900; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 160, 32);
        }
        this.addPipe(650, groundY, 96, true);
        this.addPipe(1600, groundY, 80, false);
        this.addPipe(2600, groundY, 96, true);
        this.addBlock(300, groundY - 160, 'question');
        this.addBlock(700, groundY - 224, 'brick');
        this.addBlock(740, groundY - 224, 'question');
        this.addBlock(1300, groundY - 160, 'brick');
        this.addBlock(1900, groundY - 192, 'question');
        this.addBlock(2300, groundY - 128, 'brick');
        this.addBlock(2700, groundY - 160, 'question');
        this.addCoinArc(1000, groundY - 100, 9, 220);
        this.addCoinArc(2400, groundY - 90, 8, 200);
        this.addSpike(1120, groundY - 32);
        this.addSpike(1152, groundY - 32);
        this.addSpike(1184, groundY - 32);
        for (let i = 0; i < 7; i++) {
          this.addEnemy(400 + i * 430, groundY - 32, spd, i % 3 === 0 ? 'koopa' : 'goomba');
        }
        this.addStaircase(3200, groundY, 6, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 18: {
        this.name = 'Mundo 4-3: Tundra Blanca';
        this._initSnowflakes();
        this.pixelWidth = 3600;
        this.addGroundSegment(0, 1050, groundY, 64);
        this.addGroundSegment(1200, 2050, groundY, 64);
        this.addGroundSegment(2200, 3000, groundY, 64);
        this.addGroundSegment(3100, 3600, groundY, 64);
        for (let fx = 350; fx < 3200; fx += 650) {
          this.addGroundSegment(fx, fx + 160, groundY - 160, 32);
        }
        this.addPipe(600, groundY, 80, true);
        this.addPipe(1500, groundY, 112, true);
        this.addPipe(2600, groundY, 96, false);
        this.addBlock(400, groundY - 160, 'question');
        this.addBlock(800, groundY - 224, 'brick');
        this.addBlock(840, groundY - 224, 'brick');
        this.addBlock(880, groundY - 224, 'question');
        this.addBlock(1300, groundY - 160, 'question');
        this.addBlock(2000, groundY - 192, 'brick');
        this.addBlock(2500, groundY - 128, 'question');
        this.addCoinRow(400, 700, groundY - 64);
        this.addCoinArc(1700, groundY - 100, 9, 230);
        this.addCoinRow(2600, 2900, groundY - 64);
        this.addSpike(1070, groundY - 32);
        this.addSpike(1102, groundY - 32);
        this.addSpike(2070, groundY - 32);
        this.addSpike(2102, groundY - 32);
        for (let i = 0; i < 7; i++) {
          this.addEnemy(400 + i * 440, groundY - 32, spd, i % 2 === 0 ? 'goomba' : 'koopa');
        }
        this.addStaircase(3300, groundY, 6, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 19: {
        this.name = 'Mundo 4-4: Ventisca';
        this._initSnowflakes();
        this.pixelWidth = 3700;
        this.addGroundSegment(0, 950, groundY, 64);
        this.addGroundSegment(1100, 1900, groundY, 64);
        this.addGroundSegment(2100, 2900, groundY, 64);
        this.addGroundSegment(3050, 3700, groundY, 64);
        for (let fx = 300; fx < 3300; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 160, 32);
        }
        this.addPipe(600, groundY, 96, true);
        this.addPipe(1500, groundY, 128, true);
        this.addPipe(2500, groundY, 112, true);
        this.addBlock(300, groundY - 160, 'question');
        this.addBlock(700, groundY - 224, 'brick');
        this.addBlock(740, groundY - 224, 'question');
        this.addBlock(780, groundY - 224, 'brick');
        this.addBlock(1200, groundY - 160, 'question');
        this.addBlock(1700, groundY - 192, 'brick');
        this.addBlock(2000, groundY - 160, 'question');
        this.addBlock(2600, groundY - 128, 'brick');
        this.addCoinRow(300, 600, groundY - 64);
        this.addCoinArc(1600, groundY - 100, 10, 240);
        this.addCoinArc(2700, groundY - 90, 8, 200);
        this.addSpike(970, groundY - 32);
        this.addSpike(1002, groundY - 32);
        this.addSpike(2070, groundY - 32);
        this.addSpike(2102, groundY - 32);
        this.addSpike(2134, groundY - 32);
        for (let i = 0; i < 8; i++) {
          this.addEnemy(400 + i * 410, groundY - 32, spd, i % 3 === 0 ? 'koopa' : 'goomba');
        }
        this.addStaircase(3400, groundY, 7, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 20: {
        this.name = 'Mundo 4-5: Montaña de Hielo';
        this._initSnowflakes();
        this.pixelWidth = 3800;
        this.addGroundSegment(0, 850, groundY, 64);
        this.addGroundSegment(1000, 1800, groundY, 64);
        this.addGroundSegment(2000, 2800, groundY, 64);
        this.addGroundSegment(2950, 3800, groundY, 64);
        for (let fx = 300; fx < 3400; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 192, 32);
        }
        this.addPipe(550, groundY, 80, true);
        this.addPipe(1300, groundY, 128, true);
        this.addPipe(2100, groundY, 128, true);
        this.addPipe(2600, groundY, 96, true);
        this.addBlock(300, groundY - 160, 'question');
        this.addBlock(600, groundY - 224, 'brick');
        this.addBlock(640, groundY - 224, 'brick');
        this.addBlock(1100, groundY - 192, 'question');
        this.addBlock(1600, groundY - 224, 'brick');
        this.addBlock(1640, groundY - 224, 'question');
        this.addBlock(2000, groundY - 160, 'brick');
        this.addBlock(2500, groundY - 192, 'question');
        this.addBlock(2800, groundY - 128, 'brick');
        this.addCoinRow(300, 600, groundY - 64);
        this.addCoinArc(1500, groundY - 100, 10, 250);
        this.addCoinArc(2700, groundY - 90, 10, 230);
        this.addSpike(870, groundY - 32);
        this.addSpike(902, groundY - 32);
        this.addSpike(934, groundY - 32);
        this.addSpike(1820, groundY - 32);
        this.addSpike(1852, groundY - 32);
        this.addSpike(2820, groundY - 32);
        this.addSpike(2852, groundY - 32);
        for (let i = 0; i < 8; i++) {
          this.addEnemy(400 + i * 420, groundY - 32, spd, i % 2 === 0 ? 'koopa' : 'goomba');
        }
        this.addStaircase(3500, groundY, 7, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 21: {
        this.name = 'Mundo 5-1: Cielo Nocturno';
        this._initStars();
        this.pixelWidth = 3500;
        this.addGroundSegment(0, 1200, groundY, 64);
        this.addGroundSegment(1350, 2200, groundY, 64);
        this.addGroundSegment(2350, 3500, groundY, 64);
        for (let fx = 500; fx < 3000; fx += 600) {
          this.addGroundSegment(fx, fx + 160, groundY - 160, 32);
        }
        this.addPipe(700, groundY, 96, true);
        this.addPipe(1700, groundY, 80, false);
        this.addPipe(2700, groundY, 96, true);
        this.addBlock(400, groundY - 128, 'question');
        this.addBlock(900, groundY - 224, 'brick');
        this.addBlock(940, groundY - 224, 'question');
        this.addBlock(1400, groundY - 160, 'brick');
        this.addBlock(2000, groundY - 192, 'question');
        this.addBlock(2500, groundY - 128, 'brick');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1600, groundY - 100, 9, 220);
        this.addCoinRow(2600, 2900, groundY - 64);
        this.addSpike(1220, groundY - 32);
        this.addSpike(1252, groundY - 32);
        for (let i = 0; i < 7; i++) {
          this.addEnemy(500 + i * 430, groundY - 32, spd, i % 2 === 0 ? 'goomba' : 'koopa');
        }
        this.addStaircase(3200, groundY, 6, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 22: {
        this.name = 'Mundo 5-2: Estrellas Fugaces';
        this._initStars();
        this.pixelWidth = 3600;
        this.addGroundSegment(0, 1100, groundY, 64);
        this.addGroundSegment(1250, 2100, groundY, 64);
        this.addGroundSegment(2300, 3100, groundY, 64);
        this.addGroundSegment(3200, 3600, groundY, 64);
        for (let fx = 300; fx < 3200; fx += 650) {
          this.addGroundSegment(fx, fx + 192, groundY - 192, 32);
        }
        this.addPipe(600, groundY, 96, true);
        this.addPipe(1600, groundY, 128, true);
        this.addPipe(2600, groundY, 96, false);
        this.addBlock(300, groundY - 160, 'question');
        this.addBlock(700, groundY - 256, 'brick');
        this.addBlock(740, groundY - 256, 'question');
        this.addBlock(1300, groundY - 192, 'brick');
        this.addBlock(1900, groundY - 160, 'question');
        this.addBlock(2300, groundY - 224, 'brick');
        this.addBlock(2700, groundY - 128, 'question');
        this.addCoinArc(1000, groundY - 100, 10, 230);
        this.addCoinArc(2400, groundY - 90, 9, 220);
        this.addSpike(1120, groundY - 32);
        this.addSpike(1152, groundY - 32);
        this.addSpike(1184, groundY - 32);
        this.addSpike(2120, groundY - 32);
        this.addSpike(2152, groundY - 32);
        for (let i = 0; i < 8; i++) {
          this.addEnemy(400 + i * 420, groundY - 32, spd, i % 3 === 0 ? 'koopa' : 'goomba');
        }
        this.addStaircase(3300, groundY, 6, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 23: {
        this.name = 'Mundo 5-3: Galaxia Oscura';
        this._initStars();
        this.pixelWidth = 3700;
        this.addGroundSegment(0, 1000, groundY, 64);
        this.addGroundSegment(1200, 2000, groundY, 64);
        this.addGroundSegment(2200, 3000, groundY, 64);
        this.addGroundSegment(3150, 3700, groundY, 64);
        for (let fx = 300; fx < 3300; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 192, 32);
        }
        this.addPipe(600, groundY, 96, true);
        this.addPipe(1500, groundY, 128, true);
        this.addPipe(2500, groundY, 128, true);
        this.addBlock(300, groundY - 192, 'question');
        this.addBlock(700, groundY - 256, 'brick');
        this.addBlock(740, groundY - 256, 'brick');
        this.addBlock(780, groundY - 256, 'question');
        this.addBlock(1200, groundY - 192, 'question');
        this.addBlock(1800, groundY - 224, 'brick');
        this.addBlock(1840, groundY - 224, 'question');
        this.addBlock(2200, groundY - 160, 'brick');
        this.addBlock(2600, groundY - 192, 'question');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1700, groundY - 100, 10, 250);
        this.addCoinArc(2800, groundY - 90, 9, 220);
        for (let j = 0; j < 4; j++) {
          this.addSpike(1020 + j * 32, groundY - 32);
          this.addSpike(2020 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 8; i++) {
          this.addEnemy(400 + i * 420, groundY - 32, spd, i % 2 === 0 ? 'goomba' : 'koopa');
        }
        this.addStaircase(3400, groundY, 7, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 24: {
        this.name = 'Mundo 5-4: Nebulosa Violeta';
        this._initStars();
        this.pixelWidth = 3800;
        this.addGroundSegment(0, 950, groundY, 64);
        this.addGroundSegment(1100, 1950, groundY, 64);
        this.addGroundSegment(2150, 2950, groundY, 64);
        this.addGroundSegment(3100, 3800, groundY, 64);
        for (let fx = 300; fx < 3500; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 224, 32);
        }
        this.addPipe(600, groundY, 96, true);
        this.addPipe(1500, groundY, 128, true);
        this.addPipe(2500, groundY, 128, true);
        this.addPipe(3200, groundY, 96, true);
        this.addBlock(300, groundY - 192, 'question');
        this.addBlock(700, groundY - 256, 'brick');
        this.addBlock(740, groundY - 256, 'question');
        this.addBlock(1200, groundY - 192, 'brick');
        this.addBlock(1700, groundY - 256, 'question');
        this.addBlock(2000, groundY - 192, 'brick');
        this.addBlock(2600, groundY - 224, 'question');
        this.addBlock(2800, groundY - 128, 'brick');
        this.addCoinRow(300, 600, groundY - 64);
        this.addCoinArc(1600, groundY - 100, 10, 250);
        this.addCoinArc(2700, groundY - 100, 10, 240);
        for (let j = 0; j < 5; j++) {
          this.addSpike(970 + j * 32, groundY - 32);
        }
        for (let j = 0; j < 4; j++) {
          this.addSpike(2970 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 9; i++) {
          this.addEnemy(400 + i * 390, groundY - 32, spd, i % 3 === 0 ? 'koopa' : 'goomba');
        }
        this.addStaircase(3500, groundY, 7, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 25: {
        this.name = 'Mundo 5-5: Coloso Nocturno';
        this._initStars();
        this.pixelWidth = 4000;
        this.addGroundSegment(0, 850, groundY, 64);
        this.addGroundSegment(1050, 1850, groundY, 64);
        this.addGroundSegment(2050, 2850, groundY, 64);
        this.addGroundSegment(3050, 4000, groundY, 64);
        for (let fx = 300; fx < 3700; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 224, 32);
        }
        this.addPipe(600, groundY, 80, true);
        this.addPipe(1300, groundY, 128, true);
        this.addPipe(2100, groundY, 144, true);
        this.addPipe(2800, groundY, 128, true);
        this.addBlock(300, groundY - 192, 'question');
        this.addBlock(600, groundY - 256, 'brick');
        this.addBlock(640, groundY - 256, 'brick');
        this.addBlock(680, groundY - 256, 'question');
        this.addBlock(1100, groundY - 192, 'question');
        this.addBlock(1600, groundY - 256, 'brick');
        this.addBlock(1640, groundY - 256, 'question');
        this.addBlock(2100, groundY - 224, 'brick');
        this.addBlock(2500, groundY - 192, 'question');
        this.addBlock(2900, groundY - 160, 'brick');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1600, groundY - 100, 10, 250);
        this.addCoinArc(2700, groundY - 100, 10, 250);
        for (let j = 0; j < 5; j++) {
          this.addSpike(870 + j * 32, groundY - 32);
          this.addSpike(1870 + j * 32, groundY - 32);
          this.addSpike(2870 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 9; i++) {
          this.addEnemy(400 + i * 400, groundY - 32, spd, i % 2 === 0 ? 'goomba' : 'koopa');
        }
        this.addStaircase(3700, groundY, 8, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 26: {
        this.name = 'Mundo 6-1: Volcán Dormido';
        this._initLavaBubbles();
        this.pixelWidth = 3600;
        this.addGroundSegment(0, 1100, groundY, 64);
        this.addGroundSegment(1250, 2100, groundY, 64);
        this.addGroundSegment(2250, 3100, groundY, 64);
        this.addGroundSegment(3200, 3600, groundY, 64);
        for (let fx = 400; fx < 3200; fx += 700) {
          this.addGroundSegment(fx, fx + 160, groundY - 192, 32);
        }
        this.addPipe(600, groundY, 96, true);
        this.addPipe(1700, groundY, 128, true);
        this.addPipe(2700, groundY, 112, true);
        this.addBlock(300, groundY - 192, 'question');
        this.addBlock(700, groundY - 256, 'brick');
        this.addBlock(740, groundY - 256, 'question');
        this.addBlock(1300, groundY - 160, 'brick');
        this.addBlock(1900, groundY - 224, 'question');
        this.addBlock(2300, groundY - 192, 'brick');
        this.addBlock(2700, groundY - 128, 'question');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1700, groundY - 100, 10, 240);
        for (let j = 0; j < 4; j++) {
          this.addSpike(1120 + j * 32, groundY - 32);
          this.addSpike(2120 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 8; i++) {
          this.addEnemy(400 + i * 400, groundY - 32, spd, i % 2 === 0 ? 'goomba' : 'koopa');
        }
        this.addStaircase(3300, groundY, 6, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 27: {
        this.name = 'Mundo 6-2: Ríos de Lava';
        this._initLavaBubbles();
        this.pixelWidth = 3700;
        this.addGroundSegment(0, 1050, groundY, 64);
        this.addGroundSegment(1200, 2050, groundY, 64);
        this.addGroundSegment(2250, 3050, groundY, 64);
        this.addGroundSegment(3200, 3700, groundY, 64);
        for (let fx = 350; fx < 3300; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 192, 32);
        }
        this.addPipe(600, groundY, 96, true);
        this.addPipe(1600, groundY, 128, true);
        this.addPipe(2600, groundY, 128, true);
        this.addBlock(300, groundY - 224, 'question');
        this.addBlock(700, groundY - 256, 'brick');
        this.addBlock(740, groundY - 256, 'brick');
        this.addBlock(780, groundY - 256, 'question');
        this.addBlock(1200, groundY - 192, 'brick');
        this.addBlock(1800, groundY - 256, 'question');
        this.addBlock(1840, groundY - 256, 'brick');
        this.addBlock(2300, groundY - 192, 'question');
        this.addBlock(2700, groundY - 160, 'brick');
        this.addCoinArc(1000, groundY - 100, 10, 240);
        this.addCoinArc(2500, groundY - 100, 10, 230);
        for (let j = 0; j < 5; j++) {
          this.addSpike(1070 + j * 32, groundY - 32);
          this.addSpike(2070 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 9; i++) {
          this.addEnemy(400 + i * 390, groundY - 32, spd, i % 3 === 0 ? 'koopa' : 'goomba');
        }
        this.addStaircase(3400, groundY, 7, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 28: {
        this.name = 'Mundo 6-3: Caldera';
        this._initLavaBubbles();
        this.pixelWidth = 3900;
        this.addGroundSegment(0, 950, groundY, 64);
        this.addGroundSegment(1150, 1950, groundY, 64);
        this.addGroundSegment(2200, 3000, groundY, 64);
        this.addGroundSegment(3200, 3900, groundY, 64);
        for (let fx = 300; fx < 3500; fx += 650) {
          this.addGroundSegment(fx, fx + 192, groundY - 224, 32);
        }
        this.addPipe(600, groundY, 96, true);
        this.addPipe(1500, groundY, 144, true);
        this.addPipe(2500, groundY, 144, true);
        this.addPipe(3300, groundY, 112, true);
        this.addBlock(300, groundY - 224, 'question');
        this.addBlock(700, groundY - 288, 'brick');
        this.addBlock(740, groundY - 288, 'question');
        this.addBlock(1200, groundY - 224, 'brick');
        this.addBlock(1700, groundY - 256, 'question');
        this.addBlock(1740, groundY - 256, 'brick');
        this.addBlock(2200, groundY - 224, 'question');
        this.addBlock(2600, groundY - 192, 'brick');
        this.addBlock(2900, groundY - 160, 'question');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1700, groundY - 100, 11, 260);
        this.addCoinArc(2900, groundY - 90, 10, 240);
        for (let j = 0; j < 6; j++) {
          this.addSpike(970 + j * 32, groundY - 32);
        }
        for (let j = 0; j < 6; j++) {
          this.addSpike(2000 + j * 32, groundY - 32);
        }
        for (let j = 0; j < 5; j++) {
          this.addSpike(3020 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 9; i++) {
          this.addEnemy(400 + i * 390, groundY - 32, spd, i % 2 === 0 ? 'goomba' : 'koopa');
        }
        this.addStaircase(3600, groundY, 7, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 29: {
        this.name = 'Mundo 6-4: Inferno';
        this._initLavaBubbles();
        this.pixelWidth = 4200;
        this.addGroundSegment(0, 900, groundY, 64);
        this.addGroundSegment(1100, 1900, groundY, 64);
        this.addGroundSegment(2100, 2900, groundY, 64);
        this.addGroundSegment(3100, 3900, groundY, 64);
        this.addGroundSegment(4000, 4200, groundY, 64);
        for (let fx = 300; fx < 4000; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 256, 32);
        }
        this.addPipe(600, groundY, 96, true);
        this.addPipe(1500, groundY, 144, true);
        this.addPipe(2500, groundY, 144, true);
        this.addPipe(3400, groundY, 128, true);
        this.addBlock(300, groundY - 256, 'question');
        this.addBlock(700, groundY - 288, 'brick');
        this.addBlock(740, groundY - 288, 'brick');
        this.addBlock(780, groundY - 288, 'question');
        this.addBlock(1200, groundY - 256, 'question');
        this.addBlock(1600, groundY - 288, 'brick');
        this.addBlock(1640, groundY - 288, 'question');
        this.addBlock(2100, groundY - 256, 'brick');
        this.addBlock(2500, groundY - 288, 'question');
        this.addBlock(2900, groundY - 224, 'brick');
        this.addBlock(3100, groundY - 192, 'question');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1700, groundY - 100, 11, 270);
        this.addCoinArc(3000, groundY - 100, 11, 260);
        for (let j = 0; j < 7; j++) {
          this.addSpike(920 + j * 32, groundY - 32);
          this.addSpike(1920 + j * 32, groundY - 32);
          this.addSpike(2920 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 10; i++) {
          this.addEnemy(400 + i * 380, groundY - 32, spd, i % 2 === 0 ? 'goomba' : 'koopa');
        }
        this.addStaircase(3800, groundY, 8, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 30: {
        this.name = 'Mundo 6-5: Corazón Volcánico';
        this._initLavaBubbles();
        this.pixelWidth = 4500;
        this.addGroundSegment(0, 800, groundY, 64);
        this.addGroundSegment(1000, 1800, groundY, 64);
        this.addGroundSegment(2000, 2800, groundY, 64);
        this.addGroundSegment(3000, 3800, groundY, 64);
        this.addGroundSegment(3950, 4500, groundY, 64);
        for (let fx = 300; fx < 4200; fx += 650) {
          this.addGroundSegment(fx, fx + 192, groundY - 256, 32);
        }
        this.addPipe(550, groundY, 96, true);
        this.addPipe(1400, groundY, 160, true);
        this.addPipe(2300, groundY, 160, true);
        this.addPipe(3200, groundY, 144, true);
        this.addPipe(4100, groundY, 128, true);
        this.addBlock(300, groundY - 256, 'question');
        this.addBlock(700, groundY - 320, 'brick');
        this.addBlock(740, groundY - 320, 'brick');
        this.addBlock(780, groundY - 320, 'question');
        this.addBlock(1200, groundY - 256, 'question');
        this.addBlock(1600, groundY - 320, 'brick');
        this.addBlock(1640, groundY - 320, 'question');
        this.addBlock(1680, groundY - 320, 'brick');
        this.addBlock(2100, groundY - 256, 'question');
        this.addBlock(2500, groundY - 288, 'brick');
        this.addBlock(2900, groundY - 224, 'question');
        this.addBlock(3100, groundY - 256, 'brick');
        this.addBlock(3500, groundY - 288, 'question');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1600, groundY - 110, 12, 280);
        this.addCoinArc(3000, groundY - 110, 12, 280);
        for (let j = 0; j < 8; j++) {
          this.addSpike(820 + j * 32, groundY - 32);
          this.addSpike(1820 + j * 32, groundY - 32);
          this.addSpike(2820 + j * 32, groundY - 32);
          this.addSpike(3820 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 10; i++) {
          this.addEnemy(400 + i * 390, groundY - 32, spd, i % 2 === 0 ? 'koopa' : 'goomba');
        }
        this.addStaircase(4200, groundY, 9, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      default: {
        this.name = `Mundo Extra ${n}`;
        this.pixelWidth = 3200;
        this.addGroundSegment(0, 3200, groundY, 64);
        this._setFlagAndCastle(groundY);
        break;
      }
    }
  }

  // ─── HARD LEVELS ──────────────────────────────────────────────────────────

  buildHardLevel(n) {
    const groundY = 416;
    const ts = this.tileSize;
    const spd = 1.5 + n * 0.06;

    // Bioma assignment para difícil
    if (n <= 5) {
      this.theme = 2; this.bgColor = '#0a1128';
    } else if (n <= 10) {
      this.theme = 3; this.bgColor = '#230909';
    } else if (n <= 15) {
      this.theme = 6; this.bgColor = '#050a1a';
    } else if (n <= 20) {
      this.theme = 4; this.bgColor = '#e8c97a';
    } else if (n <= 25) {
      this.theme = 5; this.bgColor = '#b8d4f0';
    } else {
      this.theme = 1; this.bgColor = '#5c94fc';
    }

    switch (n) {

      case 1: {
        this.name = 'Difícil 1-1: Caverna Hostil';
        this.pixelWidth = 3500;
        this.addGroundSegment(0, 3500, 0, 32);
        this.addGroundSegment(0, 1000, groundY, 64);
        this.addGroundSegment(1200, 2000, groundY, 64);
        this.addGroundSegment(2200, 3500, groundY, 64);
        // Ceiling close
        this.addGroundSegment(0, 3500, 0, 48);
        for (let fx = 400; fx < 3000; fx += 500) {
          this.addGroundSegment(fx, fx + 160, groundY - 192, 32);
        }
        this.addPipe(600, groundY, 128, true);
        this.addPipe(1500, groundY, 144, true);
        this.addPipe(2800, groundY, 128, true);
        this.addBlock(300, groundY - 160, 'question');
        this.addBlock(800, groundY - 224, 'brick');
        this.addBlock(840, groundY - 224, 'question');
        this.addBlock(1400, groundY - 192, 'brick');
        this.addBlock(2300, groundY - 160, 'question');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1700, groundY - 90, 8, 200);
        for (let j = 0; j < 6; j++) {
          this.addSpike(1020 + j * 32, groundY - 32);
          this.addSpike(2020 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 7; i++) {
          this.addEnemy(500 + i * 410, groundY - 32, spd, i % 2 === 0 ? 'spiky' : 'goomba');
        }
        this.addStaircase(3200, groundY, 6, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 2: {
        this.name = 'Difícil 1-2: Laberinto de Piedra';
        this.pixelWidth = 3600;
        this.addGroundSegment(0, 3600, 0, 48);
        this.addGroundSegment(0, 900, groundY, 64);
        this.addGroundSegment(1100, 1900, groundY, 64);
        this.addGroundSegment(2100, 2900, groundY, 64);
        this.addGroundSegment(3050, 3600, groundY, 64);
        for (let fx = 300; fx < 3200; fx += 550) {
          this.addGroundSegment(fx, fx + 160, groundY - 224, 32);
        }
        this.addPipe(550, groundY, 128, true);
        this.addPipe(1500, groundY, 160, true);
        this.addPipe(2600, groundY, 144, true);
        this.addBlock(300, groundY - 192, 'question');
        this.addBlock(700, groundY - 256, 'brick');
        this.addBlock(740, groundY - 256, 'brick');
        this.addBlock(1200, groundY - 192, 'question');
        this.addBlock(1900, groundY - 224, 'brick');
        this.addBlock(2300, groundY - 192, 'question');
        this.addBlock(2700, groundY - 160, 'brick');
        this.addCoinArc(1000, groundY - 100, 9, 220);
        this.addCoinArc(2500, groundY - 90, 8, 200);
        for (let j = 0; j < 7; j++) {
          this.addSpike(920 + j * 32, groundY - 32);
          this.addSpike(1920 + j * 32, groundY - 32);
          this.addSpike(2920 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 8; i++) {
          this.addEnemy(400 + i * 400, groundY - 32, spd, i % 3 === 0 ? 'spiky' : i % 2 === 0 ? 'koopa' : 'goomba');
        }
        this.addStaircase(3300, groundY, 6, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 3: {
        this.name = 'Difícil 1-3: Pasaje Peligroso';
        this.pixelWidth = 3700;
        this.addGroundSegment(0, 3700, 0, 48);
        this.addGroundSegment(0, 850, groundY, 64);
        this.addGroundSegment(1050, 1850, groundY, 64);
        this.addGroundSegment(2050, 2850, groundY, 64);
        this.addGroundSegment(3050, 3700, groundY, 64);
        for (let fx = 300; fx < 3300; fx += 600) {
          this.addGroundSegment(fx, fx + 192, groundY - 224, 32);
        }
        this.addPipe(550, groundY, 144, true);
        this.addPipe(1450, groundY, 160, true);
        this.addPipe(2450, groundY, 160, true);
        this.addBlock(300, groundY - 224, 'question');
        this.addBlock(700, groundY - 288, 'brick');
        this.addBlock(740, groundY - 288, 'question');
        this.addBlock(780, groundY - 288, 'brick');
        this.addBlock(1200, groundY - 224, 'question');
        this.addBlock(1800, groundY - 256, 'brick');
        this.addBlock(2200, groundY - 224, 'question');
        this.addBlock(2600, groundY - 192, 'brick');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1700, groundY - 100, 10, 240);
        this.addCoinArc(2700, groundY - 90, 9, 220);
        for (let j = 0; j < 8; j++) {
          this.addSpike(870 + j * 32, groundY - 32);
          this.addSpike(1870 + j * 32, groundY - 32);
          this.addSpike(2870 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 8; i++) {
          this.addEnemy(400 + i * 400, groundY - 32, spd, i % 2 === 0 ? 'spiky' : 'goomba');
        }
        this.addStaircase(3450, groundY, 7, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 4: {
        this.name = 'Difícil 1-4: Abismo Profundo';
        this.pixelWidth = 3800;
        this.addGroundSegment(0, 3800, 0, 48);
        this.addGroundSegment(0, 800, groundY, 64);
        this.addGroundSegment(1000, 1800, groundY, 64);
        this.addGroundSegment(2000, 2800, groundY, 64);
        this.addGroundSegment(3000, 3800, groundY, 64);
        for (let fx = 350; fx < 3500; fx += 650) {
          this.addGroundSegment(fx, fx + 160, groundY - 256, 32);
        }
        this.addPipe(500, groundY, 144, true);
        this.addPipe(1400, groundY, 176, true);
        this.addPipe(2400, groundY, 176, true);
        this.addPipe(3200, groundY, 144, true);
        this.addBlock(300, groundY - 256, 'question');
        this.addBlock(700, groundY - 288, 'brick');
        this.addBlock(740, groundY - 288, 'brick');
        this.addBlock(1200, groundY - 256, 'question');
        this.addBlock(1600, groundY - 288, 'brick');
        this.addBlock(1640, groundY - 288, 'question');
        this.addBlock(2100, groundY - 256, 'brick');
        this.addBlock(2500, groundY - 224, 'question');
        this.addBlock(2900, groundY - 192, 'brick');
        this.addCoinArc(1000, groundY - 100, 11, 260);
        this.addCoinArc(2600, groundY - 100, 10, 240);
        for (let j = 0; j < 9; j++) {
          this.addSpike(820 + j * 32, groundY - 32);
          this.addSpike(1820 + j * 32, groundY - 32);
          this.addSpike(2820 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 9; i++) {
          this.addEnemy(400 + i * 390, groundY - 32, spd, i % 3 === 0 ? 'spiky' : i % 2 === 0 ? 'koopa' : 'goomba');
        }
        this.addStaircase(3500, groundY, 7, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 5: {
        this.name = 'Difícil 1-5: Fin de la Oscuridad';
        this.pixelWidth = 4000;
        this.addGroundSegment(0, 4000, 0, 48);
        this.addGroundSegment(0, 750, groundY, 64);
        this.addGroundSegment(950, 1750, groundY, 64);
        this.addGroundSegment(2000, 2800, groundY, 64);
        this.addGroundSegment(3050, 3800, groundY, 64);
        this.addGroundSegment(3950, 4000, groundY, 64);
        for (let fx = 300; fx < 3700; fx += 650) {
          this.addGroundSegment(fx, fx + 192, groundY - 256, 32);
        }
        this.addPipe(500, groundY, 144, true);
        this.addPipe(1400, groundY, 176, true);
        this.addPipe(2400, groundY, 192, true);
        this.addPipe(3200, groundY, 160, true);
        this.addBlock(300, groundY - 256, 'question');
        this.addBlock(600, groundY - 288, 'brick');
        this.addBlock(640, groundY - 288, 'brick');
        this.addBlock(680, groundY - 288, 'question');
        this.addBlock(1200, groundY - 256, 'question');
        this.addBlock(1600, groundY - 288, 'brick');
        this.addBlock(1640, groundY - 288, 'question');
        this.addBlock(1680, groundY - 288, 'brick');
        this.addBlock(2100, groundY - 256, 'question');
        this.addBlock(2500, groundY - 288, 'brick');
        this.addBlock(2800, groundY - 224, 'question');
        this.addBlock(3100, groundY - 256, 'brick');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1700, groundY - 100, 11, 270);
        this.addCoinArc(3000, groundY - 100, 11, 260);
        for (let j = 0; j < 10; j++) {
          this.addSpike(770 + j * 32, groundY - 32);
          this.addSpike(1770 + j * 32, groundY - 32);
          this.addSpike(2820 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 10; i++) {
          this.addEnemy(400 + i * 360, groundY - 32, spd, i % 2 === 0 ? 'spiky' : 'koopa');
        }
        this.addStaircase(3700, groundY, 8, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 6: {
        this.name = 'Difícil 2-1: Volcán de Fuego';
        this._initLavaBubbles();
        this.pixelWidth = 3600;
        this.addGroundSegment(0, 1000, groundY, 64);
        this.addGroundSegment(1200, 2000, groundY, 64);
        this.addGroundSegment(2200, 3000, groundY, 64);
        this.addGroundSegment(3200, 3600, groundY, 64);
        for (let fx = 350; fx < 3300; fx += 650) {
          this.addGroundSegment(fx, fx + 160, groundY - 224, 32);
        }
        this.addPipe(600, groundY, 128, true);
        this.addPipe(1600, groundY, 160, true);
        this.addPipe(2600, groundY, 160, true);
        this.addBlock(300, groundY - 256, 'question');
        this.addBlock(700, groundY - 288, 'brick');
        this.addBlock(1300, groundY - 256, 'question');
        this.addBlock(1900, groundY - 288, 'brick');
        this.addBlock(1940, groundY - 288, 'question');
        this.addBlock(2300, groundY - 256, 'brick');
        this.addBlock(2700, groundY - 224, 'question');
        this.addCoinArc(900, groundY - 100, 10, 240);
        this.addCoinArc(2400, groundY - 90, 9, 220);
        for (let j = 0; j < 10; j++) {
          this.addSpike(1020 + j * 32, groundY - 32);
          this.addSpike(2020 + j * 32, groundY - 32);
          this.addSpike(3020 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 9; i++) {
          this.addEnemy(400 + i * 360, groundY - 32, spd, i % 2 === 0 ? 'spiky' : 'koopa');
        }
        this.addStaircase(3300, groundY, 7, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 7: {
        this.name = 'Difícil 2-2: Lava Interminable';
        this._initLavaBubbles();
        this.pixelWidth = 3700;
        this.addGroundSegment(0, 900, groundY, 64);
        this.addGroundSegment(1100, 1900, groundY, 64);
        this.addGroundSegment(2100, 2900, groundY, 64);
        this.addGroundSegment(3100, 3700, groundY, 64);
        for (let fx = 300; fx < 3300; fx += 600) {
          this.addGroundSegment(fx, fx + 192, groundY - 256, 32);
        }
        this.addPipe(550, groundY, 144, true);
        this.addPipe(1500, groundY, 176, true);
        this.addPipe(2500, groundY, 176, true);
        this.addPipe(3300, groundY, 128, true);
        this.addBlock(300, groundY - 256, 'question');
        this.addBlock(700, groundY - 320, 'brick');
        this.addBlock(740, groundY - 320, 'question');
        this.addBlock(1200, groundY - 256, 'brick');
        this.addBlock(1700, groundY - 288, 'question');
        this.addBlock(2100, groundY - 256, 'brick');
        this.addBlock(2500, groundY - 288, 'question');
        this.addBlock(2900, groundY - 224, 'brick');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1700, groundY - 100, 11, 260);
        this.addCoinArc(3000, groundY - 90, 10, 240);
        for (let j = 0; j < 10; j++) {
          this.addSpike(920 + j * 32, groundY - 32);
          this.addSpike(1920 + j * 32, groundY - 32);
          this.addSpike(2920 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 9; i++) {
          this.addEnemy(400 + i * 360, groundY - 32, spd, i % 3 === 0 ? 'spiky' : i % 2 === 0 ? 'koopa' : 'goomba');
        }
        this.addStaircase(3400, groundY, 7, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 8: {
        this.name = 'Difícil 2-3: Grieta Ardiente';
        this._initLavaBubbles();
        this.pixelWidth = 3900;
        this.addGroundSegment(0, 850, groundY, 64);
        this.addGroundSegment(1100, 1900, groundY, 64);
        this.addGroundSegment(2150, 2950, groundY, 64);
        this.addGroundSegment(3200, 3900, groundY, 64);
        for (let fx = 300; fx < 3500; fx += 650) {
          this.addGroundSegment(fx, fx + 192, groundY - 288, 32);
        }
        this.addPipe(550, groundY, 144, true);
        this.addPipe(1500, groundY, 192, true);
        this.addPipe(2600, groundY, 192, true);
        this.addPipe(3400, groundY, 160, true);
        this.addBlock(300, groundY - 288, 'question');
        this.addBlock(700, groundY - 320, 'brick');
        this.addBlock(740, groundY - 320, 'brick');
        this.addBlock(780, groundY - 320, 'question');
        this.addBlock(1200, groundY - 288, 'question');
        this.addBlock(1700, groundY - 320, 'brick');
        this.addBlock(1740, groundY - 320, 'question');
        this.addBlock(2200, groundY - 256, 'brick');
        this.addBlock(2600, groundY - 288, 'question');
        this.addBlock(3000, groundY - 224, 'brick');
        this.addCoinArc(1000, groundY - 100, 11, 260);
        this.addCoinArc(2600, groundY - 100, 11, 260);
        for (let j = 0; j < 11; j++) {
          this.addSpike(870 + j * 32, groundY - 32);
          this.addSpike(1970 + j * 32, groundY - 32);
          this.addSpike(3020 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 10; i++) {
          this.addEnemy(400 + i * 360, groundY - 32, spd, i % 2 === 0 ? 'spiky' : 'koopa');
        }
        this.addStaircase(3650, groundY, 8, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 9: {
        this.name = 'Difícil 2-4: Montaña Ígnea';
        this._initLavaBubbles();
        this.pixelWidth = 4100;
        this.addGroundSegment(0, 800, groundY, 64);
        this.addGroundSegment(1000, 1800, groundY, 64);
        this.addGroundSegment(2000, 2800, groundY, 64);
        this.addGroundSegment(3000, 3800, groundY, 64);
        this.addGroundSegment(4000, 4100, groundY, 64);
        for (let fx = 300; fx < 3700; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 288, 32);
        }
        this.addPipe(500, groundY, 160, true);
        this.addPipe(1400, groundY, 192, true);
        this.addPipe(2400, groundY, 208, true);
        this.addPipe(3400, groundY, 192, true);
        this.addBlock(300, groundY - 288, 'question');
        this.addBlock(700, groundY - 352, 'brick');
        this.addBlock(740, groundY - 352, 'brick');
        this.addBlock(1200, groundY - 288, 'question');
        this.addBlock(1600, groundY - 320, 'brick');
        this.addBlock(1640, groundY - 320, 'question');
        this.addBlock(2100, groundY - 288, 'brick');
        this.addBlock(2500, groundY - 320, 'question');
        this.addBlock(2900, groundY - 256, 'brick');
        this.addBlock(3100, groundY - 288, 'question');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1700, groundY - 100, 11, 270);
        this.addCoinArc(3100, groundY - 100, 11, 260);
        for (let j = 0; j < 12; j++) {
          this.addSpike(820 + j * 32, groundY - 32);
          this.addSpike(1820 + j * 32, groundY - 32);
          this.addSpike(2820 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 10; i++) {
          this.addEnemy(400 + i * 370, groundY - 32, spd, i % 3 === 0 ? 'spiky' : i % 2 === 0 ? 'koopa' : 'goomba');
        }
        this.addStaircase(3800, groundY, 8, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 10: {
        this.name = 'Difícil 2-5: Volcán Final';
        this._initLavaBubbles();
        this.pixelWidth = 4300;
        this.addGroundSegment(0, 750, groundY, 64);
        this.addGroundSegment(950, 1750, groundY, 64);
        this.addGroundSegment(2000, 2800, groundY, 64);
        this.addGroundSegment(3050, 3850, groundY, 64);
        this.addGroundSegment(4100, 4300, groundY, 64);
        for (let fx = 300; fx < 4000; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 288, 32);
        }
        this.addPipe(500, groundY, 160, true);
        this.addPipe(1400, groundY, 192, true);
        this.addPipe(2500, groundY, 208, true);
        this.addPipe(3500, groundY, 208, true);
        this.addPipe(4200, groundY, 160, true);
        this.addBlock(300, groundY - 288, 'question');
        this.addBlock(700, groundY - 352, 'brick');
        this.addBlock(740, groundY - 352, 'brick');
        this.addBlock(780, groundY - 352, 'question');
        this.addBlock(1200, groundY - 288, 'brick');
        this.addBlock(1600, groundY - 352, 'question');
        this.addBlock(1640, groundY - 352, 'brick');
        this.addBlock(2000, groundY - 288, 'question');
        this.addBlock(2500, groundY - 320, 'brick');
        this.addBlock(2900, groundY - 288, 'question');
        this.addBlock(3100, groundY - 256, 'brick');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1700, groundY - 100, 12, 280);
        this.addCoinArc(3200, groundY - 100, 12, 280);
        for (let j = 0; j < 12; j++) {
          this.addSpike(770 + j * 32, groundY - 32);
          this.addSpike(1770 + j * 32, groundY - 32);
          this.addSpike(2820 + j * 32, groundY - 32);
          this.addSpike(3870 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 10; i++) {
          this.addEnemy(400 + i * 390, groundY - 32, spd, i % 2 === 0 ? 'spiky' : 'koopa');
        }
        this.addStaircase(4000, groundY, 9, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 11: {
        this.name = 'Difícil 3-1: Noche Eterna';
        this._initStars();
        this.pixelWidth = 3700;
        this.addGroundSegment(0, 1000, groundY, 64);
        this.addGroundSegment(1200, 2000, groundY, 64);
        this.addGroundSegment(2200, 3000, groundY, 64);
        this.addGroundSegment(3200, 3700, groundY, 64);
        for (let fx = 350; fx < 3300; fx += 650) {
          this.addGroundSegment(fx, fx + 192, groundY - 256, 32);
        }
        this.addPipe(600, groundY, 144, true);
        this.addPipe(1600, groundY, 176, true);
        this.addPipe(2700, groundY, 160, true);
        this.addBlock(300, groundY - 256, 'question');
        this.addBlock(700, groundY - 288, 'brick');
        this.addBlock(740, groundY - 288, 'question');
        this.addBlock(1300, groundY - 256, 'brick');
        this.addBlock(1800, groundY - 288, 'question');
        this.addBlock(2300, groundY - 256, 'brick');
        this.addBlock(2700, groundY - 224, 'question');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1700, groundY - 100, 11, 260);
        this.addCoinArc(2900, groundY - 90, 10, 240);
        for (let j = 0; j < 10; j++) {
          this.addSpike(1020 + j * 32, groundY - 32);
          this.addSpike(2020 + j * 32, groundY - 32);
          this.addSpike(3020 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 9; i++) {
          this.addEnemy(400 + i * 360, groundY - 32, spd, i % 2 === 0 ? 'spiky' : 'goomba');
        }
        this.addStaircase(3450, groundY, 7, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 12: {
        this.name = 'Difícil 3-2: Abismo Sideral';
        this._initStars();
        this.pixelWidth = 3900;
        this.addGroundSegment(0, 900, groundY, 64);
        this.addGroundSegment(1100, 1900, groundY, 64);
        this.addGroundSegment(2200, 3000, groundY, 64);
        this.addGroundSegment(3250, 3900, groundY, 64);
        for (let fx = 300; fx < 3500; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 288, 32);
        }
        this.addPipe(550, groundY, 160, true);
        this.addPipe(1500, groundY, 192, true);
        this.addPipe(2600, groundY, 192, true);
        this.addPipe(3400, groundY, 160, true);
        this.addBlock(300, groundY - 288, 'question');
        this.addBlock(700, groundY - 320, 'brick');
        this.addBlock(740, groundY - 320, 'brick');
        this.addBlock(780, groundY - 320, 'question');
        this.addBlock(1300, groundY - 288, 'brick');
        this.addBlock(1800, groundY - 320, 'question');
        this.addBlock(1840, groundY - 320, 'brick');
        this.addBlock(2300, groundY - 288, 'question');
        this.addBlock(2700, groundY - 256, 'brick');
        this.addBlock(3100, groundY - 224, 'question');
        this.addCoinArc(1000, groundY - 100, 11, 270);
        this.addCoinArc(2600, groundY - 100, 11, 260);
        for (let j = 0; j < 11; j++) {
          this.addSpike(920 + j * 32, groundY - 32);
          this.addSpike(1970 + j * 32, groundY - 32);
          this.addSpike(3020 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 10; i++) {
          this.addEnemy(400 + i * 360, groundY - 32, spd, i % 3 === 0 ? 'spiky' : i % 2 === 0 ? 'koopa' : 'goomba');
        }
        this.addStaircase(3650, groundY, 8, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 13: {
        this.name = 'Difícil 3-3: Constelación Oscura';
        this._initStars();
        this.pixelWidth = 4000;
        this.addGroundSegment(0, 850, groundY, 64);
        this.addGroundSegment(1050, 1850, groundY, 64);
        this.addGroundSegment(2100, 2900, groundY, 64);
        this.addGroundSegment(3150, 3900, groundY, 64);
        this.addGroundSegment(4000, 4000, groundY, 64);
        for (let fx = 300; fx < 3700; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 288, 32);
        }
        this.addPipe(550, groundY, 160, true);
        this.addPipe(1450, groundY, 208, true);
        this.addPipe(2550, groundY, 208, true);
        this.addPipe(3500, groundY, 176, true);
        this.addBlock(300, groundY - 288, 'question');
        this.addBlock(700, groundY - 352, 'brick');
        this.addBlock(740, groundY - 352, 'question');
        this.addBlock(1200, groundY - 288, 'brick');
        this.addBlock(1600, groundY - 352, 'question');
        this.addBlock(1640, groundY - 352, 'brick');
        this.addBlock(2200, groundY - 320, 'question');
        this.addBlock(2600, groundY - 288, 'brick');
        this.addBlock(3000, groundY - 256, 'question');
        this.addBlock(3300, groundY - 288, 'brick');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1700, groundY - 100, 12, 280);
        this.addCoinArc(3100, groundY - 100, 12, 270);
        for (let j = 0; j < 12; j++) {
          this.addSpike(870 + j * 32, groundY - 32);
          this.addSpike(1870 + j * 32, groundY - 32);
          this.addSpike(2920 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 10; i++) {
          this.addEnemy(400 + i * 360, groundY - 32, spd, i % 2 === 0 ? 'spiky' : 'koopa');
        }
        this.addStaircase(3800, groundY, 8, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 14: {
        this.name = 'Difícil 3-4: Universo Hostil';
        this._initStars();
        this.pixelWidth = 4200;
        this.addGroundSegment(0, 800, groundY, 64);
        this.addGroundSegment(1000, 1800, groundY, 64);
        this.addGroundSegment(2050, 2850, groundY, 64);
        this.addGroundSegment(3100, 3900, groundY, 64);
        this.addGroundSegment(4100, 4200, groundY, 64);
        for (let fx = 300; fx < 3900; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 288, 32);
        }
        this.addPipe(500, groundY, 160, true);
        this.addPipe(1400, groundY, 208, true);
        this.addPipe(2400, groundY, 224, true);
        this.addPipe(3400, groundY, 208, true);
        this.addPipe(4100, groundY, 160, true);
        this.addBlock(300, groundY - 288, 'question');
        this.addBlock(700, groundY - 352, 'brick');
        this.addBlock(740, groundY - 352, 'brick');
        this.addBlock(780, groundY - 352, 'question');
        this.addBlock(1200, groundY - 288, 'brick');
        this.addBlock(1600, groundY - 352, 'question');
        this.addBlock(1640, groundY - 352, 'brick');
        this.addBlock(2100, groundY - 320, 'question');
        this.addBlock(2500, groundY - 352, 'brick');
        this.addBlock(2800, groundY - 288, 'question');
        this.addBlock(3100, groundY - 256, 'brick');
        this.addCoinArc(1000, groundY - 100, 12, 280);
        this.addCoinArc(2600, groundY - 100, 12, 280);
        this.addCoinArc(3800, groundY - 100, 11, 260);
        for (let j = 0; j < 12; j++) {
          this.addSpike(820 + j * 32, groundY - 32);
          this.addSpike(1820 + j * 32, groundY - 32);
          this.addSpike(2870 + j * 32, groundY - 32);
          this.addSpike(3920 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 10; i++) {
          this.addEnemy(400 + i * 390, groundY - 32, spd, i % 3 === 0 ? 'spiky' : i % 2 === 0 ? 'koopa' : 'goomba');
        }
        this.addStaircase(4000, groundY, 9, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 15: {
        this.name = 'Difícil 3-5: Colapso Estelar';
        this._initStars();
        this.pixelWidth = 4500;
        this.addGroundSegment(0, 750, groundY, 64);
        this.addGroundSegment(1000, 1800, groundY, 64);
        this.addGroundSegment(2050, 2850, groundY, 64);
        this.addGroundSegment(3100, 3900, groundY, 64);
        this.addGroundSegment(4150, 4500, groundY, 64);
        for (let fx = 300; fx < 4200; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 288, 32);
        }
        this.addPipe(500, groundY, 160, true);
        this.addPipe(1400, groundY, 208, true);
        this.addPipe(2400, groundY, 224, true);
        this.addPipe(3400, groundY, 224, true);
        this.addPipe(4300, groundY, 192, true);
        this.addBlock(300, groundY - 320, 'question');
        this.addBlock(700, groundY - 384, 'brick');
        this.addBlock(740, groundY - 384, 'brick');
        this.addBlock(780, groundY - 384, 'question');
        this.addBlock(1200, groundY - 320, 'brick');
        this.addBlock(1600, groundY - 384, 'question');
        this.addBlock(1640, groundY - 384, 'brick');
        this.addBlock(1680, groundY - 384, 'question');
        this.addBlock(2100, groundY - 320, 'brick');
        this.addBlock(2500, groundY - 352, 'question');
        this.addBlock(2900, groundY - 288, 'brick');
        this.addBlock(3100, groundY - 320, 'question');
        this.addBlock(3500, groundY - 288, 'brick');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1700, groundY - 100, 12, 290);
        this.addCoinArc(3100, groundY - 100, 12, 290);
        this.addCoinArc(4200, groundY - 100, 11, 260);
        for (let j = 0; j < 13; j++) {
          this.addSpike(770 + j * 32, groundY - 32);
          this.addSpike(1820 + j * 32, groundY - 32);
          this.addSpike(2870 + j * 32, groundY - 32);
          this.addSpike(3920 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 11; i++) {
          this.addEnemy(400 + i * 370, groundY - 32, spd, i % 2 === 0 ? 'spiky' : 'koopa');
        }
        this.addStaircase(4250, groundY, 9, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 16: {
        this.name = 'Difícil 4-1: Dunas Malditas';
        this.pixelWidth = 3800;
        this.addGroundSegment(0, 1000, groundY, 64);
        this.addGroundSegment(1200, 2000, groundY, 64);
        this.addGroundSegment(2200, 3000, groundY, 64);
        this.addGroundSegment(3200, 3800, groundY, 64);
        for (let fx = 350; fx < 3400; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 288, 32);
        }
        this.addPipe(600, groundY, 160, true);
        this.addPipe(1600, groundY, 192, true);
        this.addPipe(2700, groundY, 192, true);
        this.addBlock(300, groundY - 288, 'question');
        this.addBlock(700, groundY - 352, 'brick');
        this.addBlock(1300, groundY - 288, 'question');
        this.addBlock(1800, groundY - 352, 'brick');
        this.addBlock(1840, groundY - 352, 'question');
        this.addBlock(2300, groundY - 288, 'brick');
        this.addBlock(2800, groundY - 256, 'question');
        this.addCoinArc(1000, groundY - 100, 11, 260);
        this.addCoinArc(2600, groundY - 100, 11, 250);
        for (let j = 0; j < 12; j++) {
          this.addSpike(1020 + j * 32, groundY - 32);
          this.addSpike(2020 + j * 32, groundY - 32);
          this.addSpike(3020 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 10; i++) {
          this.addEnemy(400 + i * 360, groundY - 32, spd, i % 2 === 0 ? 'spiky' : 'koopa');
        }
        this.addStaircase(3550, groundY, 8, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 17: {
        this.name = 'Difícil 4-2: Desierto de Fuego';
        this.pixelWidth = 4000;
        this.addGroundSegment(0, 900, groundY, 64);
        this.addGroundSegment(1100, 1900, groundY, 64);
        this.addGroundSegment(2200, 3000, groundY, 64);
        this.addGroundSegment(3250, 4000, groundY, 64);
        for (let fx = 300; fx < 3700; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 288, 32);
        }
        this.addPipe(550, groundY, 160, true);
        this.addPipe(1500, groundY, 208, true);
        this.addPipe(2600, groundY, 208, true);
        this.addPipe(3500, groundY, 176, true);
        this.addBlock(300, groundY - 288, 'question');
        this.addBlock(700, groundY - 352, 'brick');
        this.addBlock(740, groundY - 352, 'brick');
        this.addBlock(780, groundY - 352, 'question');
        this.addBlock(1300, groundY - 288, 'brick');
        this.addBlock(1700, groundY - 352, 'question');
        this.addBlock(1740, groundY - 352, 'brick');
        this.addBlock(2300, groundY - 320, 'question');
        this.addBlock(2700, groundY - 288, 'brick');
        this.addBlock(3100, groundY - 256, 'question');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1700, groundY - 100, 12, 280);
        this.addCoinArc(3200, groundY - 100, 11, 260);
        for (let j = 0; j < 12; j++) {
          this.addSpike(920 + j * 32, groundY - 32);
          this.addSpike(2020 + j * 32, groundY - 32);
          this.addSpike(3120 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 10; i++) {
          this.addEnemy(400 + i * 360, groundY - 32, spd, i % 3 === 0 ? 'spiky' : i % 2 === 0 ? 'koopa' : 'goomba');
        }
        this.addStaircase(3800, groundY, 8, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 18: {
        this.name = 'Difícil 4-3: Vórtice Arenoso';
        this.pixelWidth = 4100;
        this.addGroundSegment(0, 850, groundY, 64);
        this.addGroundSegment(1100, 1900, groundY, 64);
        this.addGroundSegment(2200, 3000, groundY, 64);
        this.addGroundSegment(3300, 4100, groundY, 64);
        for (let fx = 300; fx < 3800; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 320, 32);
        }
        this.addPipe(550, groundY, 160, true);
        this.addPipe(1500, groundY, 208, true);
        this.addPipe(2600, groundY, 224, true);
        this.addPipe(3600, groundY, 208, true);
        this.addBlock(300, groundY - 320, 'question');
        this.addBlock(700, groundY - 352, 'brick');
        this.addBlock(740, groundY - 352, 'question');
        this.addBlock(1200, groundY - 320, 'brick');
        this.addBlock(1600, groundY - 352, 'question');
        this.addBlock(1640, groundY - 352, 'brick');
        this.addBlock(2200, groundY - 320, 'question');
        this.addBlock(2600, groundY - 352, 'brick');
        this.addBlock(3000, groundY - 288, 'question');
        this.addBlock(3300, groundY - 320, 'brick');
        this.addCoinArc(1000, groundY - 100, 12, 280);
        this.addCoinArc(2600, groundY - 100, 12, 280);
        this.addCoinArc(3800, groundY - 100, 11, 260);
        for (let j = 0; j < 13; j++) {
          this.addSpike(870 + j * 32, groundY - 32);
          this.addSpike(1970 + j * 32, groundY - 32);
          this.addSpike(3070 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 11; i++) {
          this.addEnemy(400 + i * 360, groundY - 32, spd, i % 2 === 0 ? 'spiky' : 'koopa');
        }
        this.addStaircase(3900, groundY, 9, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 19: {
        this.name = 'Difícil 4-4: Tormenta Perpetua';
        this.pixelWidth = 4300;
        this.addGroundSegment(0, 800, groundY, 64);
        this.addGroundSegment(1050, 1850, groundY, 64);
        this.addGroundSegment(2150, 2950, groundY, 64);
        this.addGroundSegment(3250, 4050, groundY, 64);
        this.addGroundSegment(4250, 4300, groundY, 64);
        for (let fx = 300; fx < 4000; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 320, 32);
        }
        this.addPipe(500, groundY, 160, true);
        this.addPipe(1400, groundY, 208, true);
        this.addPipe(2500, groundY, 240, true);
        this.addPipe(3500, groundY, 224, true);
        this.addPipe(4200, groundY, 192, true);
        this.addBlock(300, groundY - 320, 'question');
        this.addBlock(700, groundY - 384, 'brick');
        this.addBlock(740, groundY - 384, 'brick');
        this.addBlock(780, groundY - 384, 'question');
        this.addBlock(1200, groundY - 320, 'brick');
        this.addBlock(1600, groundY - 384, 'question');
        this.addBlock(1640, groundY - 384, 'brick');
        this.addBlock(2200, groundY - 352, 'question');
        this.addBlock(2600, groundY - 320, 'brick');
        this.addBlock(3000, groundY - 288, 'question');
        this.addBlock(3200, groundY - 320, 'brick');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1700, groundY - 100, 12, 290);
        this.addCoinArc(3200, groundY - 100, 12, 280);
        this.addCoinArc(4100, groundY - 100, 11, 260);
        for (let j = 0; j < 13; j++) {
          this.addSpike(820 + j * 32, groundY - 32);
          this.addSpike(1870 + j * 32, groundY - 32);
          this.addSpike(2970 + j * 32, groundY - 32);
          this.addSpike(4070 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 11; i++) {
          this.addEnemy(400 + i * 360, groundY - 32, spd, i % 3 === 0 ? 'spiky' : i % 2 === 0 ? 'koopa' : 'goomba');
        }
        this.addStaircase(4100, groundY, 9, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 20: {
        this.name = 'Difícil 4-5: Desierto Infernal';
        this.pixelWidth = 4500;
        this.addGroundSegment(0, 750, groundY, 64);
        this.addGroundSegment(1000, 1800, groundY, 64);
        this.addGroundSegment(2100, 2900, groundY, 64);
        this.addGroundSegment(3200, 4000, groundY, 64);
        this.addGroundSegment(4250, 4500, groundY, 64);
        for (let fx = 300; fx < 4200; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 320, 32);
        }
        this.addPipe(500, groundY, 160, true);
        this.addPipe(1400, groundY, 224, true);
        this.addPipe(2500, groundY, 240, true);
        this.addPipe(3600, groundY, 240, true);
        this.addPipe(4350, groundY, 192, true);
        this.addBlock(300, groundY - 320, 'question');
        this.addBlock(700, groundY - 384, 'brick');
        this.addBlock(740, groundY - 384, 'brick');
        this.addBlock(780, groundY - 384, 'question');
        this.addBlock(820, groundY - 384, 'brick');
        this.addBlock(1200, groundY - 320, 'question');
        this.addBlock(1600, groundY - 384, 'brick');
        this.addBlock(1640, groundY - 384, 'question');
        this.addBlock(2200, groundY - 352, 'brick');
        this.addBlock(2600, groundY - 384, 'question');
        this.addBlock(3000, groundY - 320, 'brick');
        this.addBlock(3200, groundY - 288, 'question');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1700, groundY - 100, 13, 300);
        this.addCoinArc(3300, groundY - 100, 13, 290);
        this.addCoinArc(4300, groundY - 100, 11, 260);
        for (let j = 0; j < 14; j++) {
          this.addSpike(770 + j * 32, groundY - 32);
          this.addSpike(1820 + j * 32, groundY - 32);
          this.addSpike(2920 + j * 32, groundY - 32);
          this.addSpike(4020 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 11; i++) {
          this.addEnemy(400 + i * 390, groundY - 32, spd, i % 2 === 0 ? 'spiky' : 'koopa');
        }
        this.addStaircase(4300, groundY, 10, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 21: {
        this.name = 'Difícil 5-1: Glaciar Mortal';
        this._initSnowflakes();
        this.pixelWidth = 3900;
        this.addGroundSegment(0, 950, groundY, 64);
        this.addGroundSegment(1200, 2000, groundY, 64);
        this.addGroundSegment(2300, 3100, groundY, 64);
        this.addGroundSegment(3400, 3900, groundY, 64);
        for (let fx = 350; fx < 3600; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 288, 32);
        }
        this.addPipe(600, groundY, 160, true);
        this.addPipe(1600, groundY, 208, true);
        this.addPipe(2700, groundY, 208, true);
        this.addPipe(3500, groundY, 176, true);
        this.addBlock(300, groundY - 288, 'question');
        this.addBlock(700, groundY - 352, 'brick');
        this.addBlock(1300, groundY - 288, 'question');
        this.addBlock(1800, groundY - 352, 'brick');
        this.addBlock(1840, groundY - 352, 'question');
        this.addBlock(2300, groundY - 320, 'brick');
        this.addBlock(2800, groundY - 256, 'question');
        this.addBlock(3200, groundY - 288, 'brick');
        this.addCoinArc(1000, groundY - 100, 11, 270);
        this.addCoinArc(2600, groundY - 100, 11, 260);
        for (let j = 0; j < 13; j++) {
          this.addSpike(970 + j * 32, groundY - 32);
          this.addSpike(2070 + j * 32, groundY - 32);
          this.addSpike(3170 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 10; i++) {
          this.addEnemy(400 + i * 360, groundY - 32, spd, i % 2 === 0 ? 'spiky' : 'koopa');
        }
        this.addStaircase(3700, groundY, 8, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 22: {
        this.name = 'Difícil 5-2: Tundra del Juicio';
        this._initSnowflakes();
        this.pixelWidth = 4100;
        this.addGroundSegment(0, 900, groundY, 64);
        this.addGroundSegment(1150, 1950, groundY, 64);
        this.addGroundSegment(2250, 3050, groundY, 64);
        this.addGroundSegment(3350, 4100, groundY, 64);
        for (let fx = 300; fx < 3800; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 288, 32);
        }
        this.addPipe(550, groundY, 160, true);
        this.addPipe(1500, groundY, 208, true);
        this.addPipe(2600, groundY, 224, true);
        this.addPipe(3600, groundY, 208, true);
        this.addBlock(300, groundY - 288, 'question');
        this.addBlock(700, groundY - 352, 'brick');
        this.addBlock(740, groundY - 352, 'brick');
        this.addBlock(780, groundY - 352, 'question');
        this.addBlock(1300, groundY - 288, 'brick');
        this.addBlock(1700, groundY - 352, 'question');
        this.addBlock(1740, groundY - 352, 'brick');
        this.addBlock(2300, groundY - 320, 'question');
        this.addBlock(2700, groundY - 288, 'brick');
        this.addBlock(3100, groundY - 256, 'question');
        this.addBlock(3400, groundY - 288, 'brick');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1700, groundY - 100, 12, 280);
        this.addCoinArc(3200, groundY - 100, 12, 270);
        for (let j = 0; j < 13; j++) {
          this.addSpike(920 + j * 32, groundY - 32);
          this.addSpike(2020 + j * 32, groundY - 32);
          this.addSpike(3120 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 11; i++) {
          this.addEnemy(400 + i * 360, groundY - 32, spd, i % 3 === 0 ? 'spiky' : i % 2 === 0 ? 'koopa' : 'goomba');
        }
        this.addStaircase(3900, groundY, 9, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 23: {
        this.name = 'Difícil 5-3: Avalancha de Hielo';
        this._initSnowflakes();
        this.pixelWidth = 4200;
        this.addGroundSegment(0, 850, groundY, 64);
        this.addGroundSegment(1100, 1900, groundY, 64);
        this.addGroundSegment(2200, 3000, groundY, 64);
        this.addGroundSegment(3300, 4100, groundY, 64);
        this.addGroundSegment(4200, 4200, groundY, 64);
        for (let fx = 300; fx < 3900; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 320, 32);
        }
        this.addPipe(550, groundY, 160, true);
        this.addPipe(1500, groundY, 208, true);
        this.addPipe(2600, groundY, 240, true);
        this.addPipe(3600, groundY, 224, true);
        this.addBlock(300, groundY - 320, 'question');
        this.addBlock(700, groundY - 384, 'brick');
        this.addBlock(740, groundY - 384, 'question');
        this.addBlock(1200, groundY - 320, 'brick');
        this.addBlock(1600, groundY - 384, 'question');
        this.addBlock(1640, groundY - 384, 'brick');
        this.addBlock(2200, groundY - 352, 'question');
        this.addBlock(2600, groundY - 384, 'brick');
        this.addBlock(3000, groundY - 320, 'question');
        this.addBlock(3300, groundY - 288, 'brick');
        this.addCoinArc(1000, groundY - 100, 12, 290);
        this.addCoinArc(2600, groundY - 100, 12, 280);
        this.addCoinArc(3900, groundY - 100, 11, 260);
        for (let j = 0; j < 14; j++) {
          this.addSpike(870 + j * 32, groundY - 32);
          this.addSpike(1970 + j * 32, groundY - 32);
          this.addSpike(3070 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 11; i++) {
          this.addEnemy(400 + i * 360, groundY - 32, spd, i % 2 === 0 ? 'spiky' : 'koopa');
        }
        this.addStaircase(4000, groundY, 9, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 24: {
        this.name = 'Difícil 5-4: Colapso Glacial';
        this._initSnowflakes();
        this.pixelWidth = 4400;
        this.addGroundSegment(0, 800, groundY, 64);
        this.addGroundSegment(1050, 1850, groundY, 64);
        this.addGroundSegment(2150, 2950, groundY, 64);
        this.addGroundSegment(3250, 4050, groundY, 64);
        this.addGroundSegment(4300, 4400, groundY, 64);
        for (let fx = 300; fx < 4100; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 320, 32);
        }
        this.addPipe(500, groundY, 160, true);
        this.addPipe(1400, groundY, 224, true);
        this.addPipe(2500, groundY, 240, true);
        this.addPipe(3600, groundY, 240, true);
        this.addPipe(4350, groundY, 192, true);
        this.addBlock(300, groundY - 320, 'question');
        this.addBlock(700, groundY - 384, 'brick');
        this.addBlock(740, groundY - 384, 'brick');
        this.addBlock(780, groundY - 384, 'question');
        this.addBlock(1200, groundY - 320, 'brick');
        this.addBlock(1600, groundY - 384, 'question');
        this.addBlock(1640, groundY - 384, 'brick');
        this.addBlock(2200, groundY - 352, 'question');
        this.addBlock(2600, groundY - 384, 'brick');
        this.addBlock(3000, groundY - 320, 'question');
        this.addBlock(3200, groundY - 288, 'brick');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1700, groundY - 100, 13, 300);
        this.addCoinArc(3300, groundY - 100, 13, 290);
        this.addCoinArc(4300, groundY - 100, 11, 260);
        for (let j = 0; j < 14; j++) {
          this.addSpike(820 + j * 32, groundY - 32);
          this.addSpike(1870 + j * 32, groundY - 32);
          this.addSpike(2970 + j * 32, groundY - 32);
          this.addSpike(4070 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 11; i++) {
          this.addEnemy(400 + i * 390, groundY - 32, spd, i % 3 === 0 ? 'spiky' : i % 2 === 0 ? 'koopa' : 'goomba');
        }
        this.addStaircase(4200, groundY, 10, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 25: {
        this.name = 'Difícil 5-5: Montaña de Cristal';
        this._initSnowflakes();
        this.pixelWidth = 4700;
        this.addGroundSegment(0, 750, groundY, 64);
        this.addGroundSegment(1000, 1800, groundY, 64);
        this.addGroundSegment(2100, 2900, groundY, 64);
        this.addGroundSegment(3200, 4000, groundY, 64);
        this.addGroundSegment(4300, 4700, groundY, 64);
        for (let fx = 300; fx < 4400; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 320, 32);
        }
        this.addPipe(500, groundY, 160, true);
        this.addPipe(1400, groundY, 224, true);
        this.addPipe(2500, groundY, 256, true);
        this.addPipe(3600, groundY, 256, true);
        this.addPipe(4500, groundY, 224, true);
        this.addBlock(300, groundY - 352, 'question');
        this.addBlock(700, groundY - 416, 'brick');
        this.addBlock(740, groundY - 416, 'brick');
        this.addBlock(780, groundY - 416, 'question');
        this.addBlock(820, groundY - 416, 'brick');
        this.addBlock(1200, groundY - 352, 'question');
        this.addBlock(1600, groundY - 416, 'brick');
        this.addBlock(1640, groundY - 416, 'question');
        this.addBlock(1680, groundY - 416, 'brick');
        this.addBlock(2200, groundY - 384, 'question');
        this.addBlock(2600, groundY - 416, 'brick');
        this.addBlock(3000, groundY - 352, 'question');
        this.addBlock(3200, groundY - 320, 'brick');
        this.addBlock(3600, groundY - 384, 'question');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1700, groundY - 100, 13, 310);
        this.addCoinArc(3300, groundY - 100, 13, 300);
        this.addCoinArc(4500, groundY - 100, 12, 280);
        for (let j = 0; j < 15; j++) {
          this.addSpike(770 + j * 32, groundY - 32);
          this.addSpike(1820 + j * 32, groundY - 32);
          this.addSpike(2920 + j * 32, groundY - 32);
          this.addSpike(4020 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 12; i++) {
          this.addEnemy(400 + i * 370, groundY - 32, spd, i % 2 === 0 ? 'spiky' : 'koopa');
        }
        this.addStaircase(4500, groundY, 10, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 26: {
        this.name = 'Difícil 6-1: Pradera Infernal';
        this._addClouds(4); this._addHills(3);
        this.pixelWidth = 4000;
        this.addGroundSegment(0, 900, groundY, 64);
        this.addGroundSegment(1150, 1950, groundY, 64);
        this.addGroundSegment(2250, 3050, groundY, 64);
        this.addGroundSegment(3350, 4000, groundY, 64);
        for (let fx = 350; fx < 3700; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 288, 32);
        }
        this.addPipe(600, groundY, 160, true);
        this.addPipe(1600, groundY, 208, true);
        this.addPipe(2700, groundY, 224, true);
        this.addPipe(3600, groundY, 192, true);
        this.addBlock(300, groundY - 288, 'question');
        this.addBlock(700, groundY - 352, 'brick');
        this.addBlock(740, groundY - 352, 'brick');
        this.addBlock(1300, groundY - 288, 'question');
        this.addBlock(1800, groundY - 352, 'brick');
        this.addBlock(1840, groundY - 352, 'question');
        this.addBlock(2300, groundY - 320, 'brick');
        this.addBlock(2800, groundY - 256, 'question');
        this.addBlock(3100, groundY - 288, 'brick');
        this.addCoinArc(1000, groundY - 100, 11, 270);
        this.addCoinArc(2600, groundY - 100, 11, 260);
        this.addCoinArc(3800, groundY - 100, 10, 250);
        for (let j = 0; j < 13; j++) {
          this.addSpike(920 + j * 32, groundY - 32);
          this.addSpike(2020 + j * 32, groundY - 32);
          this.addSpike(3120 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 11; i++) {
          this.addEnemy(400 + i * 360, groundY - 32, spd, i % 2 === 0 ? 'spiky' : 'koopa');
        }
        this.addStaircase(3800, groundY, 9, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 27: {
        this.name = 'Difícil 6-2: Colinas del Caos';
        this._addClouds(4); this._addHills(3);
        this.pixelWidth = 4300;
        this.addGroundSegment(0, 850, groundY, 64);
        this.addGroundSegment(1100, 1900, groundY, 64);
        this.addGroundSegment(2200, 3000, groundY, 64);
        this.addGroundSegment(3300, 4100, groundY, 64);
        this.addGroundSegment(4250, 4300, groundY, 64);
        for (let fx = 300; fx < 4000; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 320, 32);
        }
        this.addPipe(550, groundY, 160, true);
        this.addPipe(1500, groundY, 208, true);
        this.addPipe(2600, groundY, 240, true);
        this.addPipe(3600, groundY, 224, true);
        this.addPipe(4200, groundY, 192, true);
        this.addBlock(300, groundY - 320, 'question');
        this.addBlock(700, groundY - 384, 'brick');
        this.addBlock(740, groundY - 384, 'question');
        this.addBlock(780, groundY - 384, 'brick');
        this.addBlock(1200, groundY - 320, 'brick');
        this.addBlock(1600, groundY - 384, 'question');
        this.addBlock(1640, groundY - 384, 'brick');
        this.addBlock(2200, groundY - 352, 'question');
        this.addBlock(2600, groundY - 384, 'brick');
        this.addBlock(3000, groundY - 320, 'question');
        this.addBlock(3200, groundY - 288, 'brick');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1700, groundY - 100, 12, 290);
        this.addCoinArc(3200, groundY - 100, 12, 280);
        this.addCoinArc(4100, groundY - 100, 11, 260);
        for (let j = 0; j < 14; j++) {
          this.addSpike(870 + j * 32, groundY - 32);
          this.addSpike(1970 + j * 32, groundY - 32);
          this.addSpike(3070 + j * 32, groundY - 32);
          this.addSpike(4070 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 11; i++) {
          this.addEnemy(400 + i * 390, groundY - 32, spd, i % 3 === 0 ? 'spiky' : i % 2 === 0 ? 'koopa' : 'goomba');
        }
        this.addStaircase(4100, groundY, 9, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 28: {
        this.name = 'Difícil 6-3: Valle Prohibido';
        this._addClouds(4); this._addHills(3);
        this.pixelWidth = 4600;
        this.addGroundSegment(0, 800, groundY, 64);
        this.addGroundSegment(1050, 1850, groundY, 64);
        this.addGroundSegment(2150, 2950, groundY, 64);
        this.addGroundSegment(3250, 4050, groundY, 64);
        this.addGroundSegment(4350, 4600, groundY, 64);
        for (let fx = 300; fx < 4300; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 320, 32);
        }
        this.addPipe(500, groundY, 160, true);
        this.addPipe(1400, groundY, 224, true);
        this.addPipe(2500, groundY, 256, true);
        this.addPipe(3600, groundY, 256, true);
        this.addPipe(4500, groundY, 224, true);
        this.addBlock(300, groundY - 352, 'question');
        this.addBlock(700, groundY - 416, 'brick');
        this.addBlock(740, groundY - 416, 'brick');
        this.addBlock(780, groundY - 416, 'question');
        this.addBlock(1200, groundY - 352, 'brick');
        this.addBlock(1600, groundY - 416, 'question');
        this.addBlock(1640, groundY - 416, 'brick');
        this.addBlock(2200, groundY - 384, 'question');
        this.addBlock(2600, groundY - 416, 'brick');
        this.addBlock(3000, groundY - 352, 'question');
        this.addBlock(3200, groundY - 320, 'brick');
        this.addBlock(3600, groundY - 384, 'question');
        this.addCoinArc(1000, groundY - 100, 13, 300);
        this.addCoinArc(2600, groundY - 100, 13, 300);
        this.addCoinArc(4200, groundY - 100, 12, 280);
        for (let j = 0; j < 15; j++) {
          this.addSpike(820 + j * 32, groundY - 32);
          this.addSpike(1870 + j * 32, groundY - 32);
          this.addSpike(2970 + j * 32, groundY - 32);
          this.addSpike(4070 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 12; i++) {
          this.addEnemy(400 + i * 370, groundY - 32, spd, i % 2 === 0 ? 'spiky' : 'koopa');
        }
        this.addStaircase(4400, groundY, 10, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 29: {
        this.name = 'Difícil 6-4: Horizonte del Fin';
        this._addClouds(3); this._addHills(2);
        this.pixelWidth = 4800;
        this.addGroundSegment(0, 750, groundY, 64);
        this.addGroundSegment(1000, 1800, groundY, 64);
        this.addGroundSegment(2100, 2900, groundY, 64);
        this.addGroundSegment(3200, 4000, groundY, 64);
        this.addGroundSegment(4300, 4800, groundY, 64);
        for (let fx = 300; fx < 4500; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 352, 32);
        }
        this.addPipe(500, groundY, 192, true);
        this.addPipe(1400, groundY, 240, true);
        this.addPipe(2500, groundY, 272, true);
        this.addPipe(3600, groundY, 272, true);
        this.addPipe(4600, groundY, 240, true);
        this.addBlock(300, groundY - 352, 'question');
        this.addBlock(700, groundY - 416, 'brick');
        this.addBlock(740, groundY - 416, 'brick');
        this.addBlock(780, groundY - 416, 'question');
        this.addBlock(820, groundY - 416, 'brick');
        this.addBlock(1200, groundY - 352, 'question');
        this.addBlock(1600, groundY - 416, 'brick');
        this.addBlock(1640, groundY - 416, 'question');
        this.addBlock(1680, groundY - 416, 'brick');
        this.addBlock(2200, groundY - 384, 'question');
        this.addBlock(2600, groundY - 416, 'brick');
        this.addBlock(3000, groundY - 352, 'question');
        this.addBlock(3200, groundY - 320, 'brick');
        this.addBlock(3600, groundY - 384, 'question');
        this.addBlock(4000, groundY - 352, 'brick');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1700, groundY - 100, 13, 310);
        this.addCoinArc(3300, groundY - 100, 13, 300);
        this.addCoinArc(4600, groundY - 100, 12, 280);
        for (let j = 0; j < 15; j++) {
          this.addSpike(770 + j * 32, groundY - 32);
          this.addSpike(1820 + j * 32, groundY - 32);
          this.addSpike(2920 + j * 32, groundY - 32);
          this.addSpike(4020 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 12; i++) {
          this.addEnemy(400 + i * 390, groundY - 32, spd, i % 3 === 0 ? 'spiky' : i % 2 === 0 ? 'koopa' : 'goomba');
        }
        this.addStaircase(4600, groundY, 10, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      case 30: {
        this.name = 'Difícil 6-5: La Prueba Final';
        this._addClouds(3); this._addHills(2);
        this.pixelWidth = 5000;
        this.addGroundSegment(0, 700, groundY, 64);
        this.addGroundSegment(950, 1750, groundY, 64);
        this.addGroundSegment(2050, 2850, groundY, 64);
        this.addGroundSegment(3150, 3950, groundY, 64);
        this.addGroundSegment(4250, 5000, groundY, 64);
        for (let fx = 300; fx < 4700; fx += 700) {
          this.addGroundSegment(fx, fx + 192, groundY - 384, 32);
        }
        this.addPipe(500, groundY, 192, true);
        this.addPipe(1400, groundY, 256, true);
        this.addPipe(2500, groundY, 288, true);
        this.addPipe(3600, groundY, 288, true);
        this.addPipe(4700, groundY, 256, true);
        this.addBlock(300, groundY - 384, 'question');
        this.addBlock(700, groundY - 448, 'brick');
        this.addBlock(740, groundY - 448, 'brick');
        this.addBlock(780, groundY - 448, 'question');
        this.addBlock(820, groundY - 448, 'brick');
        this.addBlock(860, groundY - 448, 'question');
        this.addBlock(1200, groundY - 384, 'brick');
        this.addBlock(1600, groundY - 448, 'question');
        this.addBlock(1640, groundY - 448, 'brick');
        this.addBlock(1680, groundY - 448, 'question');
        this.addBlock(2200, groundY - 416, 'brick');
        this.addBlock(2600, groundY - 448, 'question');
        this.addBlock(3000, groundY - 384, 'brick');
        this.addBlock(3200, groundY - 352, 'question');
        this.addBlock(3600, groundY - 416, 'brick');
        this.addBlock(4000, groundY - 384, 'question');
        this.addBlock(4300, groundY - 352, 'brick');
        this.addCoinRow(300, 700, groundY - 64);
        this.addCoinArc(1700, groundY - 100, 14, 320);
        this.addCoinArc(3300, groundY - 100, 14, 310);
        this.addCoinArc(4700, groundY - 100, 13, 300);
        for (let j = 0; j < 16; j++) {
          this.addSpike(720 + j * 32, groundY - 32);
          this.addSpike(1770 + j * 32, groundY - 32);
          this.addSpike(2870 + j * 32, groundY - 32);
          this.addSpike(3970 + j * 32, groundY - 32);
        }
        for (let i = 0; i < 12; i++) {
          this.addEnemy(400 + i * 390, groundY - 32, spd, i % 2 === 0 ? 'spiky' : 'koopa');
        }
        this.addStaircase(4800, groundY, 11, true);
        this._addCheckpoints(700);
        this._setFlagAndCastle(groundY);
        break;
      }

      default:
        this.name = `Difícil Extra ${n}`;
        this.pixelWidth = 3500;
        this.addGroundSegment(0, 3500, groundY, 64);
        this._setFlagAndCastle(groundY);
        break;
    }
  }
}

// Export
if (typeof window !== 'undefined') { window.Level = Level; }
if (typeof globalThis !== 'undefined') { globalThis.Level = Level; }
