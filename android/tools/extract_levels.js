// Extrae los 60 niveles de js/levels.js a un JSON compacto para el port nativo.
// Uso: node android/tools/extract_levels.js
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC = path.join(ROOT, 'js', 'levels.js');
const OUT = path.join(ROOT, 'android', 'app', 'src', 'main', 'assets', 'levels.json');

// Stubs mínimos de las entidades usadas al construir los niveles.
global.Block = class Block {
  constructor(x, y, size = 32, type = 'question', content = 'coin') {
    this.x = x; this.y = y; this.size = size;
    this.width = size; this.height = size;
    this.type = type; this.content = content;
    this.isEmpty = false; this.visible = true; this.isDestroyed = false;
    this.bumpOffset = 0; this.bumping = false; this.bumpTimer = 0;
  }
};
global.Coin = class Coin {
  constructor(x, y, size = 20) {
    this.x = x; this.y = y; this.width = size; this.height = size;
    this.frame = 0; this.collected = false;
  }
};
global.Enemy = class Enemy {
  constructor(x, y, width = 32, height = 30, type = 'goomba', speed = 1.2) {
    this.x = x; this.y = y; this.width = width; this.height = height;
    this.type = type; this.baseSpeed = speed; this.vx = -speed;
    this.facingRight = false; this.vy = 0; this.isAlive = true;
    this.isStomped = false; this.isFlying = type === 'paratroopa' || type === 'bat';
    this.baseY = y; this.initialY = y;
  }
};

const code = fs.readFileSync(SRC, 'utf8');
eval(code + '\nglobal.Level = Level;');

const r = (v) => Math.round(v * 100) / 100;
const levels = {};

for (const diff of ['easy', 'hard']) {
  for (let n = 1; n <= 30; n++) {
    const l = new Level(n, diff);
    levels[`${diff}-${n}`] = {
      name: l.name,
      theme: l.theme,
      bgColor: l.bgColor,
      pixelWidth: l.pixelWidth,
      pixelHeight: l.pixelHeight,
      groundY: l.groundY,
      tiles: l.tiles.map(t => [r(t.x), r(t.y), r(t.w), r(t.h), t.type]),
      blocks: l.blocks.map(b => [r(b.x), r(b.y), r(b.size), b.type, b.content]),
      coins: l.coins.map(c => [r(c.x), r(c.y), r(c.width), r(c.height)]),
      enemies: l.enemies.map(e => [r(e.x), r(e.y), r(e.width), r(e.height), e.type, r(e.baseSpeed), e.isFlying ? 1 : 0, r(e.baseY)]),
      pipes: l.pipes.map(p => [r(p.x), r(p.y), r(p.w), r(p.h), p.hasPiranha ? 1 : 0]),
      spikes: l.spikes.map(s => [r(s.x), r(s.y), r(s.w), r(s.h)]),
      flagPole: l.flagPole ? [r(l.flagPole.x), r(l.flagPole.y), r(l.flagPole.height)] : null,
      castle: l.castle ? [r(l.castle.x), r(l.castle.y), r(l.castle.width), r(l.castle.height)] : null,
      checkpoints: l.checkpoints.map(c => r(c.x)),
      clouds: l.clouds.map(c => [r(c.x), r(c.y), r(c.w)]),
      hills: l.hills.map(h => [r(h.x), r(h.y), r(h.r)])
    };
  }
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ levels }));
const bytes = fs.statSync(OUT).size;
console.log(`levels.json generado: ${Object.keys(levels).length} niveles, ${(bytes / 1024).toFixed(0)} KB`);
