// Procedural Web Audio API Sound Synthesizer & Retro Chiptune BGM
// Designed to never block gameplay execution even if the browser restricts audio

class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicEnabled = true;
    this.currentTrack = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.initialized = false;
  }

  init() {
    if (this.initialized && this.ctx) {
      try {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      } catch (e) {}
      return;
    }

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(1.0, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.setValueAtTime(0.22, this.ctx.currentTime);
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(0.35, this.ctx.currentTime);
      this.sfxGain.connect(this.masterGain);

      this.initialized = true;
    } catch (e) {
      console.warn("AudioContext init info (audio restricted by browser):", e);
    }
  }

  ensureAudio() {
    try {
      if (!this.initialized) {
        this.init();
      } else if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch (e) {
      // Audio permission may be restricted by browser policy; never crash the game
    }
  }

  setMuted(mute) {
    this.muted = mute;
    try {
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1.0, this.ctx.currentTime, 0.05);
      }
    } catch (e) {}
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  // --- SOUND EFFECTS ---

  // Jump Sound (Quick frequency slide up)
  playJump() {
    try {
      this.ensureAudio();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(450, now + 0.16);

      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.16);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + 0.17);
    } catch (e) {}
  }

  // High Spring/Bounce Sound
  playBounce() {
    try {
      this.ensureAudio();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.22);

      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.22);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + 0.23);
    } catch (e) {}
  }

  // Coin Sound: B5 (987Hz) then E6 (1318Hz)
  playCoin() {
    try {
      this.ensureAudio();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(987.77, now); // B5
      osc.frequency.setValueAtTime(1318.51, now + 0.08); // E6

      gain.gain.setValueAtTime(0.35, now);
      gain.gain.setValueAtTime(0.35, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + 0.36);
    } catch (e) {}
  }

  // Stomp Enemy Sound (Satisfying squash thud)
  playStomp() {
    try {
      this.ensureAudio();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;

      // Pitch sweep
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.12);

      gain.gain.setValueAtTime(0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.13);

      // Pop noise
      this.playNoise(now, 0.06, 0.25, 400);
    } catch (e) {}
  }

  // Block bump (solid / empty block hit from bottom)
  playBump() {
    try {
      this.ensureAudio();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.1);

      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + 0.11);
    } catch (e) {}
  }

  // Brick break sound (crunch / shatter)
  playBreak() {
    try {
      this.ensureAudio();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      this.playNoise(now, 0.18, 0.35, 800);

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.16);

      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.16);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.17);
    } catch (e) {}
  }

  // Hurt / Take damage sound
  playHurt() {
    try {
      this.ensureAudio();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.linearRampToValueAtTime(80, now + 0.28);

      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.28);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + 0.29);
    } catch (e) {}
  }

  // Extra life sound (1UP chime)
  play1Up() {
    try {
      this.ensureAudio();
      if (!this.ctx || this.muted) return;
      const notes = [330, 392, 659, 523, 587, 784];
      const duration = 0.08;
      const now = this.ctx.currentTime;

      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const startTime = now + idx * duration;

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.3, startTime);
        gain.gain.exponentialRampToValueAtTime(0.01, startTime + duration * 1.2);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(startTime);
        osc.stop(startTime + duration * 1.3);
      });
    } catch (e) {}
  }

  // Game Over Jingle
  playGameOver() {
    try {
      this.stopMusic();
      this.ensureAudio();
      if (!this.ctx || this.muted) return;

      const notes = [
        { f: 392.00, d: 0.18 }, // G4
        { f: 349.23, d: 0.18 }, // F4
        { f: 329.63, d: 0.18 }, // E4
        { f: 293.66, d: 0.18 }, // D4
        { f: 261.63, d: 0.25 }, // C4
        { f: 220.00, d: 0.25 }, // A3
        { f: 196.00, d: 0.45 }, // G3
        { f: 164.81, d: 0.60 }  // E3
      ];

      let t = this.ctx.currentTime + 0.05;
      notes.forEach(n => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n.f, t);

        gain.gain.setValueAtTime(0.35, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + n.d * 0.95);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(t);
        osc.stop(t + n.d);
        t += n.d;
      });
    } catch (e) {}
  }

  // Level Clear / Flagpole Victory Fanfare
  playLevelComplete() {
    try {
      this.stopMusic();
      this.ensureAudio();
      if (!this.ctx || this.muted) return;

      const melody = [
        { f: 392.00, d: 0.10 }, // G4
        { f: 523.25, d: 0.10 }, // C5
        { f: 659.25, d: 0.10 }, // E5
        { f: 783.99, d: 0.12 }, // G5
        { f: 659.25, d: 0.10 }, // E5
        { f: 783.99, d: 0.22 }, // G5
        { f: 1046.50, d: 0.50 } // C6
      ];

      let t = this.ctx.currentTime + 0.05;
      melody.forEach(n => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'square';
        osc.frequency.setValueAtTime(n.f, t);

        gain.gain.setValueAtTime(0.28, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + n.d * 0.92);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(t);
        osc.stop(t + n.d);
        t += n.d;
      });
    } catch (e) {}
  }

  // White noise burst helper
  playNoise(startTime, duration, volume, filterFreq) {
    try {
      if (!this.ctx) return;
      const bufferSize = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const whiteNoise = this.ctx.createBufferSource();
      whiteNoise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq || 600, startTime);
      filter.Q.setValueAtTime(1.5, startTime);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      whiteNoise.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      whiteNoise.start(startTime);
      whiteNoise.stop(startTime + duration);
    } catch (e) {}
  }

  // --- RETRO CHIPTUNE BGM GENERATOR ---

  startMusic(levelNumber = 1) {
    try {
      this.stopMusic();
      this.ensureAudio();
      if (!this.ctx) return;

      this.currentTrack = levelNumber;
      this.musicStep = 0;

      // Chiptune melodies for 3 levels
      // Level 1: Upbeat Mario-esque Overworld
      const track1 = {
        tempo: 140,
        melody: [
          { f: 330, l: 1 }, { f: 330, l: 1 }, { f: 0, l: 1 }, { f: 330, l: 1 },
          { f: 0, l: 1 },   { f: 262, l: 1 }, { f: 330, l: 2 },
          { f: 392, l: 2 }, { f: 0, l: 2 },   { f: 196, l: 2 }, { f: 0, l: 2 },
          { f: 262, l: 2 }, { f: 0, l: 1 },   { f: 196, l: 2 }, { f: 0, l: 1 },
          { f: 165, l: 2 }, { f: 0, l: 1 },   { f: 220, l: 1 }, { f: 247, l: 1 },
          { f: 233, l: 1 }, { f: 220, l: 2 }, { f: 196, l: 1 }, { f: 330, l: 2 },
          { f: 392, l: 1 }, { f: 440, l: 2 }, { f: 349, l: 1 }, { f: 392, l: 1 },
          { f: 0, l: 1 },   { f: 330, l: 2 }, { f: 262, l: 1 }, { f: 294, l: 1 },
          { f: 247, l: 2 }
        ],
        bass: [131, 131, 165, 196, 131, 196, 131, 165, 175, 175, 196, 196, 131, 165, 196, 262]
      };

      // Level 2: Underground Groovy Theme
      const track2 = {
        tempo: 125,
        melody: [
          { f: 196, l: 1 }, { f: 392, l: 1 }, { f: 175, l: 1 }, { f: 349, l: 1 },
          { f: 165, l: 1 }, { f: 330, l: 1 }, { f: 156, l: 1 }, { f: 311, l: 1 },
          { f: 131, l: 2 }, { f: 262, l: 2 }, { f: 147, l: 2 }, { f: 294, l: 2 },
          { f: 165, l: 2 }, { f: 220, l: 2 }, { f: 196, l: 4 }
        ],
        bass: [65, 65, 78, 87, 65, 73, 78, 98]
      };

      // Level 3: Castle / Dramatic Fast Theme
      const track3 = {
        tempo: 160,
        melody: [
          { f: 220, l: 1 }, { f: 247, l: 1 }, { f: 262, l: 1 }, { f: 294, l: 1 },
          { f: 330, l: 2 }, { f: 294, l: 1 }, { f: 262, l: 1 }, { f: 247, l: 2 },
          { f: 330, l: 1 }, { f: 392, l: 1 }, { f: 440, l: 2 }, { f: 415, l: 2 },
          { f: 440, l: 2 }, { f: 494, l: 2 }, { f: 523, l: 4 }
        ],
        bass: [55, 55, 65, 73, 82, 73, 65, 55]
      };

      const tracks = { 1: track1, 2: track2, 3: track3 };
      const track = tracks[levelNumber] || track1;

      let melodyIndex = 0;
      let bassIndex = 0;
      const stepDuration = 60 / track.tempo / 2; // eighth note time in seconds

      const playStep = () => {
        try {
          if (!this.musicEnabled || !this.ctx || this.muted) {
            this.musicTimer = setTimeout(playStep, stepDuration * 1000);
            return;
          }

          const now = this.ctx.currentTime;

          // Play melody note
          const mItem = track.melody[melodyIndex];
          if (mItem && mItem.f > 0) {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = levelNumber === 2 ? 'triangle' : 'square';
            osc.frequency.setValueAtTime(mItem.f, now);

            const dur = mItem.l * stepDuration * 0.9;
            g.gain.setValueAtTime(0.12, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + dur);

            osc.connect(g);
            g.connect(this.musicGain);

            osc.start(now);
            osc.stop(now + dur);
          }

          // Play bass note on every other step
          if (this.musicStep % 2 === 0) {
            const bFreq = track.bass[bassIndex % track.bass.length];
            const bOsc = this.ctx.createOscillator();
            const bGain = this.ctx.createGain();
            bOsc.type = 'triangle';
            bOsc.frequency.setValueAtTime(bFreq, now);

            const bDur = stepDuration * 1.8;
            bGain.gain.setValueAtTime(0.18, now);
            bGain.gain.exponentialRampToValueAtTime(0.001, now + bDur);

            bOsc.connect(bGain);
            bGain.connect(this.musicGain);

            bOsc.start(now);
            bOsc.stop(now + bDur);
            bassIndex++;
          }

          // Percussion click / high-hat every beat
          if (this.musicStep % 2 === 0) {
            this.playHiHat(now, 0.04, 0.06);
          }

          melodyIndex = (melodyIndex + 1) % track.melody.length;
          this.musicStep++;

          this.musicTimer = setTimeout(playStep, stepDuration * 1000);
        } catch (stepErr) {
          this.musicTimer = setTimeout(playStep, stepDuration * 1000);
        }
      };

      playStep();
    } catch (e) {
      console.warn("Music play skipped:", e);
    }
  }

  // High-hat with safe filtered noise burst (no invalid OscillatorNode types)
  playHiHat(time, duration, volume) {
    try {
      if (!this.ctx || this.muted) return;
      const bufferSize = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.4));
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(7000, time);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);

      noise.start(time);
      noise.stop(time + duration);
    } catch (e) {}
  }

  stopMusic() {
    try {
      if (this.musicTimer) {
        clearTimeout(this.musicTimer);
        this.musicTimer = null;
      }
    } catch (e) {}
  }
}

// Global sound manager instance
window.soundFX = new SoundFX();
