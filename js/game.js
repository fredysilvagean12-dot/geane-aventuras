// Main Game Controller for Geane Aventuras

class Game {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');

    // Canvas internal logical resolution (16:9 widescreen)
    this.width = 854;
    this.height = 480;
    this.canvas.width = this.width;
    this.canvas.height = this.height;

    // States: 'MENU', 'PLAYING', 'PAUSED', 'LEVEL_CLEAR', 'GAME_OVER', 'VICTORY'
    this.state = 'MENU';

    // Difficulty: 'easy' or 'hard'
    this.difficulty = 'easy';

    // 30 niveles por dificultad
    this.MAX_LEVELS = 30;

    // Gameplay stats
    this.currentLevelIndex = 1;
    this.startLevelIndex = 1; // nivel elegido desde el menú
    this.score = 0;
    this.coins = 0;
    this.time = 400;
    this.timerTick = 0;
    this.highScore = parseInt(localStorage.getItem('geane_high_score') || '0', 10);

    // Entities
    this.player = null;
    this.level = null;
    this.cameraX = 0;

    // Visual effects
    this.floatingTexts = [];
    this.particles = [];
    this.poppingCoins = [];

    // Input state
    this.keys = {
      left: false,
      right: false,
      jump: false,
      run: false
    };

    // UI elements
    this.ui = {
      startScreen: document.getElementById('start-screen'),
      hud: document.getElementById('hud'),
      touchControls: document.getElementById('touch-controls'),
      pauseModal: document.getElementById('pause-modal'),
      levelModal: document.getElementById('level-modal'),
      gameOverModal: document.getElementById('gameover-modal'),
      victoryModal: document.getElementById('victory-modal'),
      rotatePrompt: document.getElementById('rotate-prompt'),
      scoreDisplay: document.getElementById('hud-score'),
      coinsDisplay: document.getElementById('hud-coins'),
      worldDisplay: document.getElementById('hud-world'),
      timeDisplay: document.getElementById('hud-time'),
      livesDisplay: document.getElementById('hud-lives'),
      diffDisplay: document.getElementById('hud-difficulty'),
      highScoreDisplay: document.getElementById('high-score-val'),
      muteBtn: document.getElementById('btn-mute')
    };

    this.initInputs();
    this.initPWA();
    this.checkOrientation();

    window.addEventListener('resize', () => this.checkOrientation());
    window.addEventListener('orientationchange', () => this.checkOrientation());

    // Update initial high score display
    if (this.ui.highScoreDisplay) {
      this.ui.highScoreDisplay.textContent = this.highScore.toString().padStart(6, '0');
    }

    // Init level selector display
    this.startLevelIndex = 1;
    this.updateLevelSelector();

    // Start rendering loop
    this.lastTimestamp = 0;
    requestAnimationFrame((t) => this.loop(t));
  }

  // --- INITIALIZATION ---

  initPWA() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(err => {
          console.log('ServiceWorker note:', err);
        });
      });
    }
  }

  checkOrientation() {
    const isPortrait = window.innerHeight > window.innerWidth && window.innerWidth < 768;
    if (this.ui.rotatePrompt) {
      this.ui.rotatePrompt.style.display = isPortrait ? 'flex' : 'none';
    }
  }

  setDifficulty(diff) {
    this.difficulty = diff;
    const btnEasy = document.getElementById('opt-easy');
    const btnHard = document.getElementById('opt-hard');

    if (btnEasy && btnHard) {
      if (diff === 'easy') {
        btnEasy.classList.add('selected');
        btnHard.classList.remove('selected');
      } else {
        btnHard.classList.add('selected');
        btnEasy.classList.remove('selected');
      }
    }
    // Reset level selector to 1 when switching difficulty
    this.startLevelIndex = 1;
    this.updateLevelSelector();
  }

  // Advance/rewind the starting level in the menu selector
  changeStartLevel(delta) {
    this.startLevelIndex = Math.max(1, Math.min(this.MAX_LEVELS, this.startLevelIndex + delta));
    this.updateLevelSelector();
  }

  // Refresh the visual level selector in the start screen
  updateLevelSelector() {
    const numEl   = document.getElementById('selected-level-num');
    const nameEl  = document.getElementById('selected-level-name');
    const fillEl  = document.getElementById('level-progress-fill');

    if (numEl)  numEl.textContent  = this.startLevelIndex.toString().padStart(2, '0');
    if (fillEl) fillEl.style.width = ((this.startLevelIndex / this.MAX_LEVELS) * 100).toFixed(1) + '%';

    // Try to get the level name from a temporary Level instance
    if (nameEl) {
      try {
        const LevelClass = (typeof window !== 'undefined' && window.Level) ? window.Level : Level;
        const tmp = new LevelClass(this.startLevelIndex, this.difficulty);
        // Extract short biome name after the colon
        const full = tmp.name || '';
        const short = full.includes(':') ? full.split(':')[1].trim() : full;
        nameEl.textContent = short;
      } catch(e) {
        nameEl.textContent = `Nivel ${this.startLevelIndex}`;
      }
    }
  }

  startGame() {
    // 1. Immediately hide start screen & display HUD/controls so UI is instant
    if (this.ui.startScreen) this.ui.startScreen.style.display = 'none';
    if (this.ui.hud) this.ui.hud.style.display = 'flex';
    if (this.ui.touchControls) this.ui.touchControls.style.display = 'flex';
    this.state = 'PLAYING';

    // 2. Audio is unlocked safely without ever blocking the game
    try {
      if (window.soundFX) {
        window.soundFX.ensureAudio();
      }
    } catch (e) {
      console.warn("Audio start note:", e);
    }

    this.score = 0;
    this.coins = 0;
    this.currentLevelIndex = this.startLevelIndex || 1;

    try {
      this.startLevel(this.currentLevelIndex);
    } catch (err) {
      console.error("Error launching level:", err);
    }
  }

  startLevel(lvlIndex) {
    this.currentLevelIndex = lvlIndex;
    this.time = this.difficulty === 'hard' ? 300 : 400;
    this.timerTick = 0;
    this.cameraX = 0;
    this.floatingTexts = [];
    this.particles = [];
    this.poppingCoins = [];

    // Create level
    const LevelClass = (typeof window !== 'undefined' && window.Level) ? window.Level : Level;
    this.level = new LevelClass(lvlIndex, this.difficulty);

    // Create player
    const PlayerClass = (typeof window !== 'undefined' && window.Player) ? window.Player : Player;
    this.player = new PlayerClass(60, 360);
    // Ambos modos comienzan con 5 vidas; la dificultad se nota en el tiempo,
    // la velocidad y la cantidad de enemigos/pinchos.
    this.player.lives = 5;

    // Start background music safely
    try {
      if (window.soundFX) {
        window.soundFX.startMusic(lvlIndex);
      }
    } catch (e) {
      console.warn("Music start note:", e);
    }

    this.updateHUD();
  }

  // Helper method: attach both touchstart and click to any button
  // Eliminates mobile 300ms delay and prevents double-tap issues
  attachTap(elementOrId, callback) {
    const elem = typeof elementOrId === 'string' ? document.getElementById(elementOrId) : elementOrId;
    if (!elem) return;

    let touchHandled = false;

    const onTouch = (e) => {
      touchHandled = true;
      e.preventDefault();
      try {
        if (window.soundFX) window.soundFX.ensureAudio();
      } catch (err) {}
      if (navigator.vibrate) {
        try { navigator.vibrate(20); } catch (v) {}
      }
      callback(e);
      setTimeout(() => { touchHandled = false; }, 350);
    };

    const onClick = (e) => {
      if (touchHandled) {
        e.preventDefault();
        return;
      }
      try {
        if (window.soundFX) window.soundFX.ensureAudio();
      } catch (err) {}
      callback(e);
    };

    elem.addEventListener('touchstart', onTouch, { passive: false });
    elem.addEventListener('click', onClick);
  }

  // --- INPUT BINDINGS ---

  initInputs() {
    // 1. Start Screen Interactive Buttons (Touch + Click)
    this.attachTap('btn-start-game', () => this.startGame());
    this.attachTap('opt-easy', () => this.setDifficulty('easy'));
    this.attachTap('opt-hard', () => this.setDifficulty('hard'));
    this.attachTap('btn-lvl-prev', () => this.changeStartLevel(-1));
    this.attachTap('btn-lvl-next', () => this.changeStartLevel(1));

    // 2. HUD Buttons
    this.attachTap('btn-pause', () => this.togglePause());
    this.attachTap('btn-mute', () => {
      if (window.soundFX) {
        const isMuted = window.soundFX.toggleMute();
        this.ui.muteBtn.textContent = isMuted ? '🔇' : '🔊';
      }
    });
    this.attachTap('btn-fullscreen', () => this.toggleFullscreen());

    // 3. Modal Buttons (Resume, Retry, Exit)
    document.querySelectorAll('.modal-btn.resume-btn').forEach(btn => {
      this.attachTap(btn, () => {
        if (this.state === 'PAUSED') {
          this.togglePause();
        } else if (this.state === 'LEVEL_CLEAR') {
          this.nextLevel();
        } else if (this.state === 'VICTORY') {
          this.retryGame();
        }
      });
    });

    document.querySelectorAll('.modal-btn.retry-btn').forEach(btn => {
      this.attachTap(btn, () => {
        if (this.state === 'PAUSED') this.togglePause();
        this.retryGame();
      });
    });

    document.querySelectorAll('.modal-btn.exit-btn').forEach(btn => {
      this.attachTap(btn, () => this.returnToMenu());
    });

    // 4. Keyboard support
    window.addEventListener('keydown', (e) => {
      try {
        if (window.soundFX) window.soundFX.ensureAudio();
      } catch (err) {}

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        this.keys.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        this.keys.right = true;
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
        if (!this.keys.jump && this.player && this.state === 'PLAYING') {
          this.player.jump();
        }
        this.keys.jump = true;
      } else if (e.key === 'Shift' || e.key === 'x' || e.key === 'X' || e.key === 'z' || e.key === 'Z' || e.key === 'j' || e.key === 'J') {
        this.keys.run = true;
      } else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        this.togglePause();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        this.keys.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        this.keys.right = false;
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
        this.keys.jump = false;
        if (this.player) this.player.cutJump();
      } else if (e.key === 'Shift' || e.key === 'x' || e.key === 'X' || e.key === 'z' || e.key === 'Z' || e.key === 'j' || e.key === 'J') {
        this.keys.run = false;
      }
    });

    // 5. In-game Touch buttons mapping (D-Pad & Actions)
    const leftBtn = document.getElementById('btn-left');
    const rightBtn = document.getElementById('btn-right');
    const jumpBtn = document.getElementById('btn-jump');
    const runBtn = document.getElementById('btn-run');
    const leftCluster = document.querySelector('.touch-left-cluster');
    const rightCluster = document.querySelector('.touch-right-cluster');

    // D-Pad: usa targetTouches (sólo dedos que iniciaron en este cluster),
    // así los toques del cluster derecho nunca afectan izquierda/derecha.
    const updateDpadTouches = (e) => {
      e.preventDefault();
      try { if (window.soundFX) window.soundFX.ensureAudio(); } catch(err) {}

      let leftActive = false;
      let rightActive = false;

      if (leftBtn && rightBtn) {
        const leftRect = leftBtn.getBoundingClientRect();
        const rightRect = rightBtn.getBoundingClientRect();

        // targetTouches = sólo los dedos que empezaron sobre este elemento
        for (let i = 0; i < e.targetTouches.length; i++) {
          const t = e.targetTouches[i];
          if (t.clientX >= leftRect.left - 18 && t.clientX <= leftRect.right + 12 &&
              t.clientY >= leftRect.top - 20 && t.clientY <= leftRect.bottom + 20) {
            leftActive = true;
          }
          if (t.clientX >= rightRect.left - 12 && t.clientX <= rightRect.right + 18 &&
              t.clientY >= rightRect.top - 20 && t.clientY <= rightRect.bottom + 20) {
            rightActive = true;
          }
        }

        this.keys.left = leftActive;
        this.keys.right = rightActive;

        leftBtn.classList.toggle('pressed', leftActive);
        rightBtn.classList.toggle('pressed', rightActive);
      }
    };

    if (leftCluster) {
      leftCluster.addEventListener('touchstart', updateDpadTouches, { passive: false });
      leftCluster.addEventListener('touchmove', updateDpadTouches, { passive: false });
      leftCluster.addEventListener('touchend', updateDpadTouches, { passive: false });
      leftCluster.addEventListener('touchcancel', updateDpadTouches, { passive: false });
    }

    // A (saltar) y B (correr): rastreo por ID de toque independiente.
    // Cada dedo se asigna a UN botón al hacer touchstart y se libera
    // en touchend/touchcancel por su identifier — sin importar dónde
    // estén los otros dedos. Esto elimina la interferencia entre A, B
    // y las flechas del D-Pad.
    let jumpTouchId = null;
    let runTouchId  = null;

    const handleActionTouchStart = (e) => {
      e.preventDefault();
      try { if (window.soundFX) window.soundFX.ensureAudio(); } catch(err) {}
      if (!jumpBtn || !runBtn) return;

      const jumpRect = jumpBtn.getBoundingClientRect();
      const runRect  = runBtn.getBoundingClientRect();

      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];

        // Asignar dedo al botón A (saltar)
        if (jumpTouchId === null &&
            t.clientX >= jumpRect.left - 16 && t.clientX <= jumpRect.right + 16 &&
            t.clientY >= jumpRect.top  - 16 && t.clientY <= jumpRect.bottom + 16) {
          jumpTouchId = t.identifier;
          if (!this.keys.jump && this.player && this.state === 'PLAYING') {
            this.player.jump();
          }
          this.keys.jump = true;
          jumpBtn.classList.add('pressed');
        }

        // Asignar dedo al botón B (correr)
        if (runTouchId === null &&
            t.clientX >= runRect.left - 16 && t.clientX <= runRect.right + 16 &&
            t.clientY >= runRect.top  - 16 && t.clientY <= runRect.bottom + 16) {
          runTouchId = t.identifier;
          this.keys.run = true;
          runBtn.classList.add('pressed');
        }
      }
    };

    const handleActionTouchEnd = (e) => {
      e.preventDefault();

      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];

        if (t.identifier === jumpTouchId) {
          jumpTouchId = null;
          this.keys.jump = false;
          if (this.player) this.player.cutJump();
          if (jumpBtn) jumpBtn.classList.remove('pressed');
        }

        if (t.identifier === runTouchId) {
          runTouchId = null;
          this.keys.run = false;
          if (runBtn) runBtn.classList.remove('pressed');
        }
      }
    };

    if (rightCluster) {
      // touchmove eliminado intencionalmente: A y B son botones fijos,
      // no hace falta deslizar entre ellos. Esto evita falsos eventos.
      rightCluster.addEventListener('touchstart',  handleActionTouchStart, { passive: false });
      rightCluster.addEventListener('touchend',    handleActionTouchEnd,   { passive: false });
      rightCluster.addEventListener('touchcancel', handleActionTouchEnd,   { passive: false });
    }

    // Direct fallback for individual buttons (mouse & pointers)
    const bindDirectButton = (elem, onDown, onUp) => {
      if (!elem) return;
      elem.addEventListener('mousedown', (e) => {
        e.preventDefault();
        try { if (window.soundFX) window.soundFX.ensureAudio(); } catch(err) {}
        elem.classList.add('pressed');
        onDown();
      });
      elem.addEventListener('mouseup', (e) => {
        e.preventDefault();
        elem.classList.remove('pressed');
        onUp();
      });
      elem.addEventListener('mouseleave', () => {
        elem.classList.remove('pressed');
        onUp();
      });
    };

    bindDirectButton(leftBtn, () => { this.keys.left = true; }, () => { this.keys.left = false; });
    bindDirectButton(rightBtn, () => { this.keys.right = true; }, () => { this.keys.right = false; });
    bindDirectButton(jumpBtn, () => {
      this.keys.jump = true;
      if (this.player && this.state === 'PLAYING') this.player.jump();
    }, () => {
      this.keys.jump = false;
      if (this.player) this.player.cutJump();
    });
    bindDirectButton(runBtn, () => { this.keys.run = true; }, () => { this.keys.run = false; });

    // Reset all inputs on window blur (también limpia los IDs de toque para evitar estado pegado)
    window.addEventListener('blur', () => {
      this.keys.left = false;
      this.keys.right = false;
      this.keys.jump = false;
      this.keys.run = false;
      jumpTouchId = null;
      runTouchId  = null;
      document.querySelectorAll('.touch-btn').forEach(b => b.classList.remove('pressed'));
    });
  }

  toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    } catch (e) {}
  }

  togglePause() {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      if (this.ui.pauseModal) this.ui.pauseModal.style.display = 'flex';
      try {
        if (window.soundFX) window.soundFX.stopMusic();
      } catch (e) {}
    } else if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      if (this.ui.pauseModal) this.ui.pauseModal.style.display = 'none';
      try {
        if (window.soundFX) window.soundFX.startMusic(this.currentLevelIndex);
      } catch (e) {}
    }
  }

  // --- SCORE & STATS ---

  addScore(pts) {
    this.score += pts;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      localStorage.setItem('geane_high_score', this.highScore.toString());
      if (this.ui.highScoreDisplay) {
        this.ui.highScoreDisplay.textContent = this.highScore.toString().padStart(6, '0');
      }
    }
    this.updateHUD();
  }

  addCoin() {
    this.coins++;
    if (this.coins >= 100) {
      this.coins = 0;
      if (this.player) {
        this.player.lives++;
        try {
          if (window.soundFX) window.soundFX.play1Up();
        } catch (e) {}
        const FloatTextClass = (typeof window !== 'undefined' && window.FloatingText) ? window.FloatingText : FloatingText;
        this.floatingTexts.push(new FloatTextClass('¡1UP!', this.player.x, this.player.y - 25, '#4caf50'));
      }
    }
    this.updateHUD();
  }

  spawnBrickDebris(x, y) {
    const ParticleClass = (typeof window !== 'undefined' && window.Particle) ? window.Particle : Particle;
    const colors = ['#b7410e', '#8d5524', '#ff7043', '#4a1505'];
    for (let i = 0; i < 6; i++) {
      const vx = (Math.random() - 0.5) * 6;
      const vy = -3 - Math.random() * 4;
      const col = colors[Math.floor(Math.random() * colors.length)];
      this.particles.push(new ParticleClass(x, y, vx, vy, col, 6, 35));
    }
  }

  updateHUD() {
    if (this.ui.scoreDisplay) {
      this.ui.scoreDisplay.textContent = this.score.toString().padStart(6, '0');
    }
    if (this.ui.coinsDisplay) {
      this.ui.coinsDisplay.textContent = '🪙 ' + this.coins.toString().padStart(2, '0');
    }
    if (this.ui.worldDisplay) {
      this.ui.worldDisplay.textContent = `Niv. ${this.currentLevelIndex}`;
    }
    if (this.ui.timeDisplay) {
      this.ui.timeDisplay.textContent = Math.ceil(this.time).toString().padStart(3, '0');
    }
    if (this.ui.livesDisplay && this.player) {
      this.ui.livesDisplay.textContent = '❤️ ' + this.player.lives;
    }
    if (this.ui.diffDisplay) {
      this.ui.diffDisplay.textContent = this.difficulty === 'easy' ? 'FÁCIL' : 'DIFÍCIL';
    }
  }

  // --- GAMEPLAY FLOW & LEVEL COMPLETION ---

  onLevelCompleted() {
    this.state = 'LEVEL_CLEAR';
    try {
      if (window.soundFX) window.soundFX.playLevelComplete();
    } catch (e) {}

    // Time bonus
    const timeBonus = Math.floor(this.time) * 50;
    this.addScore(timeBonus);

    if (this.currentLevelIndex < this.MAX_LEVELS) {
      const titleElem = document.getElementById('level-clear-title');
      const bonusElem = document.getElementById('level-clear-bonus');
      if (titleElem) titleElem.textContent = `¡NIVEL ${this.currentLevelIndex} SUPERADO!`;
      if (bonusElem) bonusElem.textContent = `Bonus de tiempo: +${timeBonus} PTS`;
      if (this.ui.levelModal) this.ui.levelModal.style.display = 'flex';
    } else {
      const vScore = document.getElementById('victory-score');
      const vCoins = document.getElementById('victory-coins');
      if (vScore) vScore.textContent = `Puntaje Final: ${this.score}`;
      if (vCoins) vCoins.textContent = `Monedas Totales: ${this.coins}`;
      if (this.ui.victoryModal) this.ui.victoryModal.style.display = 'flex';
    }
  }

  nextLevel() {
    if (this.ui.levelModal) this.ui.levelModal.style.display = 'none';
    this.currentLevelIndex++;
    this.startLevel(this.currentLevelIndex);
    this.state = 'PLAYING';
  }

  gameOver() {
    this.state = 'GAME_OVER';
    const goScore = document.getElementById('gameover-score');
    if (goScore) goScore.textContent = `Puntaje: ${this.score}`;
    if (this.ui.gameOverModal) this.ui.gameOverModal.style.display = 'flex';
  }

  retryGame() {
    if (this.ui.gameOverModal) this.ui.gameOverModal.style.display = 'none';
    if (this.ui.victoryModal) this.ui.victoryModal.style.display = 'none';
    this.startGame();
  }

  returnToMenu() {
    if (this.ui.gameOverModal) this.ui.gameOverModal.style.display = 'none';
    if (this.ui.victoryModal) this.ui.victoryModal.style.display = 'none';
    if (this.ui.pauseModal) this.ui.pauseModal.style.display = 'none';
    if (this.ui.levelModal) this.ui.levelModal.style.display = 'none';
    if (this.ui.hud) this.ui.hud.style.display = 'none';
    if (this.ui.touchControls) this.ui.touchControls.style.display = 'none';
    if (this.ui.startScreen) this.ui.startScreen.style.display = 'flex';
    this.state = 'MENU';
    try {
      if (window.soundFX) window.soundFX.stopMusic();
    } catch (e) {}
  }

  // --- MAIN LOOP ---

  loop(timestamp) {
    this.lastTimestamp = timestamp;

    if (this.state === 'PLAYING') {
      this.update();
    }

    this.render();

    requestAnimationFrame((t) => this.loop(t));
  }

  update() {
    if (!this.player || !this.level) return;

    // 1. Timer countdown
    this.timerTick++;
    if (this.timerTick >= 60) {
      this.timerTick = 0;
      this.time--;
      this.updateHUD();
      if (this.time <= 0) {
        this.player.die(this);
      }
    }

    // 2. Update player
    this.player.update(this.keys, this.level, this);
    this.updateHUD();

    // 2b. Activar checkpoints al pasar por encima
    const newCheckpoint = this.level.updateCheckpoints(this.player.x + this.player.width / 2);
    if (newCheckpoint) {
      try { if (window.soundFX) window.soundFX.playBounce(); } catch (e) {}
      const FloatTextClass = (typeof window !== 'undefined' && window.FloatingText) ? window.FloatingText : FloatingText;
      this.floatingTexts.push(new FloatTextClass('¡CHECKPOINT!', newCheckpoint.x, (this.level.groundY || 416) - 110, '#69f0ae'));
    }

    if (this.player.isDead && this.player.y > this.level.pixelHeight + 100) {
      this.gameOver();
      return;
    }

    // 3. Update level interactive blocks (y eliminar ladrillos rotos)
    for (let i = this.level.blocks.length - 1; i >= 0; i--) {
      const block = this.level.blocks[i];
      block.update();
      if (block.isDestroyed) this.level.blocks.splice(i, 1);
    }

    // 4. Update coins animation & player pickup
    for (let i = 0; i < this.level.coins.length; i++) {
      const c = this.level.coins[i];
      if (!c.collected) {
        c.update();
        if (this.checkCollision(this.player, c)) {
          c.collected = true;
          this.addCoin();
          this.addScore(100);
          const FloatTextClass = (typeof window !== 'undefined' && window.FloatingText) ? window.FloatingText : FloatingText;
          this.floatingTexts.push(new FloatTextClass('+100', c.x, c.y - 10));
          try {
            if (window.soundFX) window.soundFX.playCoin();
          } catch (e) {}
        }
      }
    }

    // 5. Update enemies
    for (let i = 0; i < this.level.enemies.length; i++) {
      const enemy = this.level.enemies[i];
      if (enemy.isAlive) {
        enemy.update(this.level, this.player);

        if (!enemy.isStomped && this.checkCollision(this.player, enemy)) {
          const isFalling = this.player.vy > 0;
          const feetY = this.player.y + this.player.height;
          const enemyTop = enemy.y;

          if (isFalling && feetY <= enemyTop + 16 && enemy.type !== 'spiky' && enemy.type !== 'piranha') {
            enemy.stomp(this);
            this.player.vy = -9.5;
          } else {
            this.player.takeDamage(this);
          }
        }
      }
    }

    // 6. Check player collision with floor spikes
    for (let i = 0; i < this.level.spikes.length; i++) {
      const sp = this.level.spikes[i];
      if (this.checkCollision(this.player, sp)) {
        this.player.takeDamage(this);
      }
    }

    // 7. Check flagpole collision (Goal!)
    if (this.level.flagPole && !this.player.reachedGoal) {
      const fp = this.level.flagPole;
      if (this.player.x + this.player.width >= fp.x && this.player.x <= fp.x + 20) {
        if (this.player.y + this.player.height >= fp.y) {
          this.player.reachedGoal = true;
          this.player.vx = 0;
          this.player.vy = 0;
          this.player.x = fp.x - 8;
          try {
            if (window.soundFX) window.soundFX.playBounce();
          } catch (e) {}
          this.addScore(1000);
          const FloatTextClass = (typeof window !== 'undefined' && window.FloatingText) ? window.FloatingText : FloatingText;
          this.floatingTexts.push(new FloatTextClass('+1000 ¡META!', fp.x - 10, fp.y + 40, '#ffeb3b'));
        }
      }
    }

    // 8. Update popping coins & particles
    for (let i = this.poppingCoins.length - 1; i >= 0; i--) {
      const pc = this.poppingCoins[i];
      pc.update();
      if (pc.life <= 0) this.poppingCoins.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.update();
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.update();
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    // 9. Camera smooth scroll following player
    const targetCamX = this.player.x - this.width * 0.35;
    this.cameraX += (targetCamX - this.cameraX) * 0.12;

    if (this.cameraX < 0) this.cameraX = 0;
    const maxCam = this.level.pixelWidth - this.width;
    if (this.cameraX > maxCam) this.cameraX = maxCam;
  }

  checkCollision(rect1, rect2) {
    return (
      rect1.x < rect2.x + rect2.width &&
      rect1.x + rect1.width > rect2.x &&
      rect1.y < rect2.y + rect2.height &&
      rect1.y + rect1.height > rect2.y
    );
  }

  // --- RENDERING ---

  render() {
    this.ctx.clearRect(0, 0, this.width, this.height);

    if (this.level) {
      // Background color
      this.ctx.fillStyle = this.level.bgColor;
      this.ctx.fillRect(0, 0, this.width, this.height);

      this.ctx.save();
      this.ctx.translate(-Math.floor(this.cameraX), 0);

      this.level.draw(this.ctx, this.cameraX, this.width, this.height);

      for (let i = 0; i < this.poppingCoins.length; i++) {
        this.poppingCoins[i].draw(this.ctx);
      }

      for (let i = 0; i < this.particles.length; i++) {
        this.particles[i].draw(this.ctx);
      }

      if (this.player) {
        this.player.draw(this.ctx);
      }

      for (let i = 0; i < this.floatingTexts.length; i++) {
        this.floatingTexts[i].draw(this.ctx);
      }

      this.ctx.restore();
    } else {
      this.ctx.fillStyle = '#5c94fc';
      this.ctx.fillRect(0, 0, this.width, this.height);
    }
  }
}

// Instantiate game safely on load
function initGame() {
  if (!window.game) {
    window.game = new Game();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initGame);
} else {
  initGame();
}
