// Procedural Retro Sprite Engine for Geane Aventuras
// Pre-renders sprites onto offscreen canvases for blazing-fast 60 FPS mobile rendering

class SpriteRenderer {
  constructor() {
    this.cache = {};
  }

  // Draw Geane with specified action, frame, and direction
  // Colorful pixel-art girl character with animated coletas, vibrant dress, and crisp floating nametag
  drawPlayer(ctx, x, y, width, height, state, frame, facingRight = true, invulnerable = false) {
    // 1. FLOATING NAMETAG "Geane" (always visible above her head, white with crisp dark stroke)
    ctx.save();
    ctx.font = 'bold 9px "Press Start 2P", monospace, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    const tagX = Math.round(x + width / 2);
    const tagY = Math.round(y - 8);

    // Thick dark outline for 100% contrast against sky or dark backgrounds
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3.5;
    ctx.lineJoin = 'round';
    ctx.strokeText('Geane', tagX, tagY);

    // Crisp pure white text
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Geane', tagX, tagY);
    ctx.restore();

    // 2. GIRL CHARACTER SPRITE
    const isFlicker = invulnerable && Math.floor(Date.now() / 90) % 2 === 0;

    ctx.save();
    if (isFlicker) {
      ctx.globalAlpha = 0.45; // Flashing when hurt, never fully invisible
    }

    ctx.translate(x + width / 2, y + height);
    if (!facingRight) {
      ctx.scale(-1, 1);
    }

    // Scale to standard height (38px)
    const scale = height / 38;
    ctx.scale(scale, scale);

    const legPhase = Math.sin(frame * Math.PI / 2);
    let bodyBob = 0;
    let legOffset1 = 0;
    let legOffset2 = 0;
    let armAngle1 = 0;
    let armAngle2 = 0;
    let hairSway = 0;
    let skirtSway = 0;

    if (state === 'run') {
      bodyBob = Math.abs(Math.sin(frame * Math.PI)) * -2.5;
      legOffset1 = legPhase * 8;
      legOffset2 = -legPhase * 8;
      armAngle1 = -legPhase * 0.7;
      armAngle2 = legPhase * 0.7;
      hairSway = Math.sin(frame * Math.PI) * 5;
      skirtSway = legPhase * 0.15;
    } else if (state === 'jump') {
      bodyBob = -4;
      legOffset1 = -4;
      legOffset2 = 3;
      armAngle1 = -2.2; // Arm raised heroically high
      armAngle2 = 0.4;
      hairSway = -6; // Hair floats up in the air
      skirtSway = -0.1;
    } else if (state === 'fall') {
      bodyBob = -1;
      legOffset1 = 4;
      legOffset2 = 4;
      armAngle1 = 0.4;
      armAngle2 = 0.4;
      hairSway = -3;
      skirtSway = 0.1;
    } else if (state === 'victory') {
      bodyBob = Math.sin(Date.now() / 140) * 3;
      armAngle1 = -2.4; // Both arms up celebrating!
      armAngle2 = 2.4;
      hairSway = Math.sin(Date.now() / 140) * 4;
    } else {
      // idle: gentle breathing sway
      bodyBob = Math.sin(Date.now() / 300) * 0.8;
      hairSway = Math.sin(Date.now() / 300) * 1.5;
    }

    ctx.translate(0, bodyBob);

    // 1. Back Ponytail (Coleta Trasera)
    ctx.save();
    ctx.translate(-9, -28);
    ctx.rotate(hairSway * 0.05);
    // Turquoise ribbon / bow
    ctx.fillStyle = '#00e5ff';
    ctx.fillRect(-3, -3, 6, 6);
    // Bouncy chestnut locks
    ctx.fillStyle = '#8d4925';
    ctx.beginPath();
    ctx.arc(-4, 6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-6, 12, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Back Arm
    ctx.save();
    ctx.translate(-6, -23);
    ctx.rotate(armAngle2);
    ctx.fillStyle = '#e91e63'; // Vibrant magenta sleeve
    ctx.fillRect(-2, 0, 5, 8);
    ctx.fillStyle = '#ffffff'; // White cuff band
    ctx.fillRect(-2, 7, 5, 2);
    ctx.fillStyle = '#ffe0b2'; // Hand
    ctx.beginPath();
    ctx.arc(0, 10, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Back Leg
    ctx.fillStyle = '#ffffff'; // White socks
    ctx.fillRect(-7 + legOffset2 * 0.6, -10, 5, 5);
    ctx.fillStyle = '#a82835'; // Stylish ruby boots
    ctx.fillRect(-8 + legOffset2 * 0.6, -5, 7, 5);

    // 4. Front Leg
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(2 + legOffset1 * 0.6, -10, 5, 5);
    ctx.fillStyle = '#a82835';
    ctx.fillRect(2 + legOffset1 * 0.6, -5, 8, 5);

    // 5. Dress / Pleated Skirt (Ropa llamativa y colorida)
    ctx.save();
    ctx.translate(0, -18);
    ctx.rotate(skirtSway);
    ctx.fillStyle = '#ad1457'; // Inner skirt shadow
    ctx.fillRect(-10, 0, 20, 10);
    ctx.fillStyle = '#e91e63'; // Main vibrant magenta skirt
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(7, 0);
    ctx.lineTo(11, 10);
    ctx.lineTo(-11, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff'; // White frill hem on skirt
    ctx.fillRect(-11, 9, 22, 2);
    ctx.restore();

    // 6. Bodice & Golden Buckle
    ctx.fillStyle = '#d81b60'; // Dress bodice
    ctx.fillRect(-6, -26, 12, 8);
    ctx.fillStyle = '#ffd700'; // Golden belt & star
    ctx.fillRect(-7, -19, 14, 3);
    ctx.beginPath();
    ctx.arc(0, -17.5, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // White Peter-pan collar
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-3, -26, 3, 0, Math.PI * 2);
    ctx.arc(3, -26, 3, 0, Math.PI * 2);
    ctx.fill();

    // 7. Head & Adorable Face
    ctx.fillStyle = '#ffe0b2'; // Peach skin
    ctx.fillRect(-6, -34, 12, 10);

    // Large sparkling anime/pixel eyes
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, -32, 5, 6);
    ctx.fillStyle = '#7b1fa2'; // Violet/purple iris
    ctx.fillRect(1, -32, 4, 5);
    ctx.fillStyle = '#ffffff'; // Eye sparkle glints
    ctx.fillRect(1, -32, 2, 2);
    ctx.fillRect(3, -29, 1.5, 1.5);

    // Cute rosy cheeks
    ctx.fillStyle = '#ff80ab';
    ctx.fillRect(2, -26, 4, 2);
    ctx.fillRect(-5, -26, 3, 2);

    // Cheerful smile
    ctx.fillStyle = '#c2185b';
    ctx.fillRect(0, -26, 4, 1);

    // Hair Crown & Bangs
    ctx.fillStyle = '#8d4925'; // Chestnut hair
    ctx.fillRect(-7, -37, 14, 5); // Crown
    ctx.fillRect(-8, -34, 3, 8); // Back locks
    ctx.fillStyle = '#c87533'; // Honey highlight
    ctx.fillRect(-5, -36, 10, 2);
    ctx.fillStyle = '#8d4925';
    ctx.fillRect(-4, -34, 3, 4); // Bangs

    // 8. Front Ponytail (Coleta Delantera)
    ctx.save();
    ctx.translate(8, -28);
    ctx.rotate(-hairSway * 0.05);
    // Turquoise ribbon / bow
    ctx.fillStyle = '#00e5ff';
    ctx.fillRect(-3, -3, 6, 6);
    ctx.fillStyle = '#ffd54f'; // Center knot
    ctx.fillRect(-1.5, -1.5, 3, 3);
    // Bouncy chestnut ponytail
    ctx.fillStyle = '#8d4925';
    ctx.beginPath();
    ctx.arc(4, 6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c87533'; // Highlight streak
    ctx.beginPath();
    ctx.arc(4, 6, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8d4925';
    ctx.beginPath();
    ctx.arc(6, 12, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 9. Front Arm
    ctx.save();
    ctx.translate(5, -23);
    ctx.rotate(armAngle1);
    ctx.fillStyle = '#e91e63'; // Magenta sleeve
    ctx.fillRect(-2, 0, 5, 8);
    ctx.fillStyle = '#ffffff'; // White cuff
    ctx.fillRect(-2, 7, 5, 2);
    ctx.fillStyle = '#ffe0b2'; // Hand
    ctx.beginPath();
    ctx.arc(0, 10, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  // Draw Stompable Enemy (Goomba / Babosa)
  drawGoomba(ctx, x, y, width, height, frame, isStomped = false) {
    ctx.save();
    ctx.translate(x + width / 2, y + height);

    if (isStomped) {
      // Squashed flat pancake
      ctx.fillStyle = '#8d6e63';
      ctx.fillRect(-width / 2 - 4, -8, width + 8, 8);
      // Flat comical dazed eyes
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-10, -7, 6, 4);
      ctx.fillRect(4, -7, 6, 4);
      ctx.fillStyle = '#212121';
      ctx.fillRect(-8, -6, 2, 2);
      ctx.fillRect(6, -6, 2, 2);
      ctx.restore();
      return;
    }

    const waddle = Math.sin(frame * Math.PI) * 2;

    // Feet
    ctx.fillStyle = '#3e2723';
    ctx.fillRect(-width / 2 + 2, -5 + (waddle > 0 ? -2 : 0), 9, 5);
    ctx.fillRect(width / 2 - 11, -5 + (waddle < 0 ? -2 : 0), 9, 5);

    // Mushroom Body (Chestnut Brown)
    ctx.fillStyle = '#a16538';
    ctx.beginPath();
    ctx.moveTo(-width / 2, -8);
    ctx.lineTo(-width / 2 + 2, -height + 4);
    ctx.quadraticCurveTo(0, -height - 4, width / 2 - 2, -height + 4);
    ctx.lineTo(width / 2, -8);
    ctx.closePath();
    ctx.fill();

    // Belly (Cream / Peach)
    ctx.fillStyle = '#fce4cb';
    ctx.fillRect(-width / 2 + 6, -12, width - 12, 7);

    // Angry / determined eyes
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-10, -height + 10, 7, 10);
    ctx.fillRect(3, -height + 10, 7, 10);

    // Pupils looking ahead
    ctx.fillStyle = '#111111';
    ctx.fillRect(-8, -height + 13, 4, 5);
    ctx.fillRect(4, -height + 13, 4, 5);

    // Eyebrows
    ctx.fillStyle = '#000000';
    ctx.fillRect(-11, -height + 8, 9, 3);
    ctx.fillRect(2, -height + 8, 9, 3);

    ctx.restore();
  }

  // Draw Koopa (turtle walker)
  // El sprite está dibujado mirando a la derecha; se voltea si camina a la izquierda.
  drawKoopa(ctx, x, y, width, height, frame, facingRight = true) {
    ctx.save();
    ctx.translate(x + width / 2, y + height);
    if (!facingRight) {
      ctx.scale(-1, 1);
    }

    const waddle = Math.sin(frame * Math.PI) * 2;

    // Feet
    ctx.fillStyle = '#f9a825';
    ctx.fillRect(-width / 2 + 3, -5 + (waddle > 0 ? -2 : 0), 9, 5);
    ctx.fillRect(width / 2 - 12, -5 + (waddle < 0 ? -2 : 0), 9, 5);

    // Shell
    ctx.fillStyle = '#1b5e20';
    ctx.beginPath();
    ctx.ellipse(0, -height / 2 - 1, width / 2 - 1, height / 2 - 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#43a047';
    ctx.beginPath();
    ctx.ellipse(0, -height / 2 - 1, width / 2 - 6, height / 2 - 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b5e20';
    ctx.fillRect(-2, -height + 5, 3, height - 11);

    // Head
    ctx.fillStyle = '#f9a825';
    ctx.beginPath();
    ctx.arc(width / 2 - 7, -height + 8, 8, 0, Math.PI * 2);
    ctx.fill();

    // Eye
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(width / 2 - 6, -height + 4, 6, 5);
    ctx.fillStyle = '#111111';
    ctx.fillRect(width / 2 - 3, -height + 5, 3, 3);

    ctx.restore();
  }

  // Draw Paratroopa (Koopa con alas)
  drawParatroopa(ctx, x, y, width, height, frame, facingRight = true, isStomped = false) {
    if (!isStomped) {
      const flap = Math.sin(frame * Math.PI * 2) * 5;
      ctx.save();
      for (const side of [-1, 1]) {
        ctx.fillStyle = side < 0 ? '#e3f2fd' : '#ffffff';
        ctx.strokeStyle = '#90caf9';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(
          x + width / 2 + side * (width / 2 + 5),
          y + height * 0.42 - flap,
          12, 6, side * 0.6, 0, Math.PI * 2
        );
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
    this.drawKoopa(ctx, x, y, width, height, frame, facingRight);
  }

  // Draw Bat (murciélago volador)
  drawBat(ctx, x, y, width, height, frame, facingRight = true, isStomped = false) {
    ctx.save();
    ctx.translate(x + width / 2, y + height / 2);
    if (!facingRight) ctx.scale(-1, 1);

    if (isStomped) {
      ctx.fillStyle = '#4a148c';
      ctx.fillRect(-width / 2 - 2, 5, width + 4, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-9, 6, 5, 3);
      ctx.fillRect(4, 6, 5, 3);
      ctx.restore();
      return;
    }

    const flap = Math.sin(frame * Math.PI * 2) * 8;

    // Wings
    for (const side of [-1, 1]) {
      ctx.fillStyle = side < 0 ? '#5e1a8a' : '#6a1b9a';
      ctx.beginPath();
      ctx.moveTo(side * 4, -2);
      ctx.quadraticCurveTo(side * (width / 2 + 10), -12 - flap, side * (width / 2 + 7), 10);
      ctx.quadraticCurveTo(side * (width / 2 - 2), 3, side * 4, 8);
      ctx.closePath();
      ctx.fill();
      // Membrane ribs
      ctx.strokeStyle = '#311b52';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(side * 5, 0);
      ctx.lineTo(side * (width / 2 + 4), 6);
      ctx.stroke();
    }

    // Body
    ctx.fillStyle = '#4a148c';
    ctx.beginPath();
    ctx.ellipse(0, 2, 8, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ears
    ctx.fillStyle = '#311b52';
    ctx.beginPath();
    ctx.moveTo(-6, -7); ctx.lineTo(-9, -15); ctx.lineTo(-2, -9); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(4, -8); ctx.lineTo(7, -16); ctx.lineTo(9, -7); ctx.closePath(); ctx.fill();

    // Eyes
    ctx.fillStyle = '#ffeb3b';
    ctx.fillRect(1, -4, 4, 4);
    ctx.fillRect(6, -4, 3, 4);
    ctx.fillStyle = '#111111';
    ctx.fillRect(3, -3, 2, 2);
    ctx.fillRect(7, -3, 1.5, 2);

    // Fangs
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(1, 6, 2, 3);
    ctx.fillRect(5, 6, 2, 3);

    ctx.restore();
  }

  // Draw Spiky Enemy / Beetle (Fast & Spiky)
  drawSpiky(ctx, x, y, width, height, frame) {
    ctx.save();
    ctx.translate(x + width / 2, y + height);

    const waddle = Math.sin(frame * Math.PI) * 2;

    // Feet
    ctx.fillStyle = '#e65100';
    ctx.fillRect(-width / 2 + 3, -4 + (waddle > 0 ? -2 : 0), 8, 4);
    ctx.fillRect(width / 2 - 11, -4 + (waddle < 0 ? -2 : 0), 8, 4);

    // Spiky Shell (Red/Orange with spikes)
    ctx.fillStyle = '#d84315';
    ctx.beginPath();
    ctx.arc(0, -height / 2, width / 2, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();

    // Spikes on top
    ctx.fillStyle = '#ffffff';
    // Top spike
    ctx.beginPath();
    ctx.moveTo(0, -height - 5);
    ctx.lineTo(-4, -height + 2);
    ctx.lineTo(4, -height + 2);
    ctx.fill();

    // Left spike
    ctx.beginPath();
    ctx.moveTo(-10, -height + 2);
    ctx.lineTo(-13, -height + 8);
    ctx.lineTo(-6, -height + 8);
    ctx.fill();

    // Right spike
    ctx.beginPath();
    ctx.moveTo(10, -height + 2);
    ctx.lineTo(6, -height + 8);
    ctx.lineTo(13, -height + 8);
    ctx.fill();

    // Glowing eyes
    ctx.fillStyle = '#ffeb3b';
    ctx.fillRect(-7, -height / 2 + 1, 5, 5);
    ctx.fillRect(2, -height / 2 + 1, 5, 5);
    ctx.fillStyle = '#000000';
    ctx.fillRect(-5, -height / 2 + 2, 2, 3);
    ctx.fillRect(4, -height / 2 + 2, 2, 3);

    ctx.restore();
  }

  // Draw Piranha Plant in pipe
  drawPiranha(ctx, x, y, width, height, biteAnim) {
    ctx.save();
    ctx.translate(x + width / 2, y + height);

    // Green stalk
    ctx.fillStyle = '#2e7d32';
    ctx.fillRect(-5, -height + 14, 10, height - 14);

    // Red round head
    ctx.fillStyle = '#d32f2f';
    const mouthOpen = Math.sin(biteAnim * Math.PI * 2) * 5;

    // Top jaw
    ctx.beginPath();
    ctx.arc(0, -height + 8 - mouthOpen, 14, Math.PI, 0, false);
    ctx.fill();

    // Bottom jaw
    ctx.beginPath();
    ctx.arc(0, -height + 14 + mouthOpen, 12, 0, Math.PI, false);
    ctx.fill();

    // White polka dots
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-6, -height + 4 - mouthOpen, 3, 0, Math.PI * 2);
    ctx.arc(6, -height + 4 - mouthOpen, 3, 0, Math.PI * 2);
    ctx.arc(0, -height + 1 - mouthOpen, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // White sharp teeth
    ctx.beginPath();
    ctx.moveTo(-9, -height + 8 - mouthOpen);
    ctx.lineTo(-6, -height + 13 - mouthOpen);
    ctx.lineTo(-3, -height + 8 - mouthOpen);
    ctx.lineTo(0, -height + 13 - mouthOpen);
    ctx.lineTo(3, -height + 8 - mouthOpen);
    ctx.lineTo(6, -height + 13 - mouthOpen);
    ctx.lineTo(9, -height + 8 - mouthOpen);
    ctx.fill();

    ctx.restore();
  }

  // Draw Question Block
  drawQuestionBlock(ctx, x, y, size, bounceOffset = 0, isEmpty = false) {
    const drawY = y - bounceOffset;

    if (isEmpty) {
      // Empty / spent block (bronze-brown metal)
      ctx.fillStyle = '#8d6e63';
      ctx.fillRect(x, drawY, size, size);

      // Inner shadow & bevel
      ctx.strokeStyle = '#5d4037';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, drawY + 1, size - 2, size - 2);

      // Corner rivets
      ctx.fillStyle = '#3e2723';
      ctx.fillRect(x + 3, drawY + 3, 2, 2);
      ctx.fillRect(x + size - 5, drawY + 3, 2, 2);
      ctx.fillRect(x + 3, drawY + size - 5, 2, 2);
      ctx.fillRect(x + size - 5, drawY + size - 5, 2, 2);
      return;
    }

    // Active Golden Question Block
    const time = Date.now() / 250;
    const pulse = Math.sin(time) * 15;

    // Base gold color
    ctx.fillStyle = `rgb(${255}, ${190 + Math.floor(pulse)}, 0)`;
    ctx.fillRect(x, drawY, size, size);

    // Bevel highlights
    ctx.fillStyle = '#fff9c4'; // Light top/left highlight
    ctx.fillRect(x, drawY, size, 3);
    ctx.fillRect(x, drawY, 3, size);

    ctx.fillStyle = '#e65100'; // Dark bottom/right shade
    ctx.fillRect(x, drawY + size - 3, size, 3);
    ctx.fillRect(x + size - 3, drawY, 3, size);

    // Corner rivets
    ctx.fillStyle = '#795548';
    ctx.fillRect(x + 3, drawY + 3, 3, 3);
    ctx.fillRect(x + size - 6, drawY + 3, 3, 3);
    ctx.fillRect(x + 3, drawY + size - 6, 3, 3);
    ctx.fillRect(x + size - 6, drawY + size - 6, 3, 3);

    // Animated '?' text
    ctx.fillStyle = '#5d4037';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', x + size / 2 + 1, drawY + size / 2 + 1);

    ctx.fillStyle = '#ffffff';
    ctx.fillText('?', x + size / 2, drawY + size / 2);
  }

  // Draw Brick Block
  drawBrickBlock(ctx, x, y, size, bounceOffset = 0, theme = 1) {
    const drawY = y - bounceOffset;

    // Palette based on theme (1: normal, 2: underground blue stone, 3: volcano dark fortress)
    let baseColor = '#b7410e';
    let darkMortar = '#4a1505';
    let highlight = '#ff7043';

    if (theme === 2) {
      baseColor = '#37474f';
      darkMortar = '#102027';
      highlight = '#62727b';
    } else if (theme === 3) {
      baseColor = '#424242';
      darkMortar = '#212121';
      highlight = '#616161';
    }

    ctx.fillStyle = baseColor;
    ctx.fillRect(x, drawY, size, size);

    // Mortar lines (brick pattern)
    ctx.fillStyle = darkMortar;
    ctx.strokeStyle = darkMortar;
    ctx.lineWidth = 1;
    // Horizontal lines
    ctx.fillRect(x, drawY + size / 2 - 1, size, 2);
    // Outer border
    ctx.strokeRect(x + 0.5, drawY + 0.5, size - 1, size - 1);

    // Vertical brick joints
    ctx.fillRect(x + size / 2 - 1, drawY, 2, size / 2);
    ctx.fillRect(x + size / 4 - 1, drawY + size / 2, 2, size / 2);
    ctx.fillRect(x + 3 * size / 4 - 1, drawY + size / 2, 2, size / 2);

    // Subtle 3D highlight
    ctx.fillStyle = highlight;
    ctx.fillRect(x + 1, drawY + 1, size - 2, 2);
    ctx.fillRect(x + 1, drawY + 1, 2, size - 2);
  }

  // Draw Ground Tile
  drawGround(ctx, x, y, width, height, theme = 1) {
    if (theme === 1) {
      // Pradera: Grass Top + Dirt
      ctx.fillStyle = '#4caf50';
      ctx.fillRect(x, y, width, 6);
      ctx.fillStyle = '#81c784';
      ctx.fillRect(x, y, width, 2);
      ctx.fillStyle = '#8d5524';
      ctx.fillRect(x, y + 6, width, height - 6);
      ctx.fillStyle = '#5c3818';
      ctx.fillRect(x + 6, y + 12, 4, 3);
      ctx.fillRect(x + 20, y + 18, 5, 4);
      ctx.fillRect(x + 12, y + 26, 3, 3);

    } else if (theme === 2) {
      // Caverna: Crystal Cave Ground
      ctx.fillStyle = '#00acc1';
      ctx.fillRect(x, y, width, 5);
      ctx.fillStyle = '#263238';
      ctx.fillRect(x, y + 5, width, height - 5);
      ctx.fillStyle = '#37474f';
      ctx.fillRect(x + 8, y + 12, 6, 4);
      ctx.fillRect(x + 22, y + 20, 4, 4);

    } else if (theme === 3) {
      // Volcán: Basalt & Lava veins
      ctx.fillStyle = '#d84315';
      ctx.fillRect(x, y, width, 4);
      ctx.fillStyle = '#212121';
      ctx.fillRect(x, y + 4, width, height - 4);
      ctx.fillStyle = '#b71c1c';
      ctx.fillRect(x + 4, y + 10, 5, 2);
      ctx.fillRect(x + 18, y + 16, 6, 2);

    } else if (theme === 4) {
      // Desierto: Sand & Clay
      ctx.fillStyle = '#f9a825';
      ctx.fillRect(x, y, width, 5);
      ctx.fillStyle = '#e65100';
      ctx.fillRect(x, y + 5, width, height - 5);
      ctx.fillStyle = '#bf360c';
      ctx.fillRect(x + 5, y + 10, 4, 3);
      ctx.fillRect(x + 18, y + 18, 6, 3);
      // Sand shimmer
      ctx.fillStyle = 'rgba(255,224,130,0.4)';
      ctx.fillRect(x + 2, y + 1, 8, 2);

    } else if (theme === 5) {
      // Nieve/Hielo: Snow cap + Ice body
      ctx.fillStyle = '#e3f2fd';
      ctx.fillRect(x, y, width, 6);
      ctx.fillStyle = '#bbdefb';
      ctx.fillRect(x, y, width, 2);
      ctx.fillStyle = '#90caf9';
      ctx.fillRect(x, y + 6, width, height - 6);
      // Ice crystal texture
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(x + 4, y + 10, 3, 6);
      ctx.fillRect(x + 20, y + 16, 2, 5);
      ctx.fillStyle = '#1565c0';
      ctx.fillRect(x + 10, y + 20, 4, 3);

    } else if (theme === 6) {
      // Noche: Dark stone with moonlit shimmer
      ctx.fillStyle = '#7986cb';
      ctx.fillRect(x, y, width, 4);
      ctx.fillStyle = '#1a237e';
      ctx.fillRect(x, y + 4, width, height - 4);
      ctx.fillStyle = '#283593';
      ctx.fillRect(x + 6, y + 12, 5, 3);
      ctx.fillRect(x + 20, y + 18, 4, 4);
      // Moon-glint on surface
      ctx.fillStyle = 'rgba(197,202,233,0.4)';
      ctx.fillRect(x + 1, y + 1, 10, 2);
    }
  }

  // Draw Cactus (Desierto biome decoration, used as pipe alternative visual)
  drawCactus(ctx, x, y, h) {
    const green = '#2e7d32';
    const lgreen = '#43a047';
    // Body
    ctx.fillStyle = green;
    ctx.fillRect(x + 8, y, 16, h);
    ctx.fillStyle = lgreen;
    ctx.fillRect(x + 10, y, 4, h);
    // Arms
    ctx.fillStyle = green;
    ctx.fillRect(x, y + h * 0.3, 10, 10);
    ctx.fillRect(x, y + h * 0.1, 10, h * 0.25);
    ctx.fillRect(x + 22, y + h * 0.45, 10, 10);
    ctx.fillRect(x + 22, y + h * 0.25, 10, h * 0.25);
    // Spines
    ctx.fillStyle = '#fff9c4';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(x + 6, y + i * (h / 4) + 5, 2, 4);
      ctx.fillRect(x + 24, y + i * (h / 4) + 8, 2, 4);
    }
  }

  // Draw Pipe (Green Mario Style Tube)
  drawPipe(ctx, x, y, width, height) {
    const lipHeight = 16;
    const lipExtend = 4;

    // 1. Pipe Lip (Flange on top)
    const lipX = x - lipExtend;
    const lipWidth = width + lipExtend * 2;

    // Body gradient
    const lipGrad = ctx.createLinearGradient(lipX, y, lipX + lipWidth, y);
    lipGrad.addColorStop(0, '#2e7d32');
    lipGrad.addColorStop(0.2, '#66bb6a');
    lipGrad.addColorStop(0.4, '#a5d6a7');
    lipGrad.addColorStop(0.7, '#2e7d32');
    lipGrad.addColorStop(1, '#1b5e20');

    ctx.fillStyle = lipGrad;
    ctx.fillRect(lipX, y, lipWidth, lipHeight);

    // Lip border
    ctx.strokeStyle = '#0d3813';
    ctx.lineWidth = 2;
    ctx.strokeRect(lipX, y, lipWidth, lipHeight);

    // 2. Pipe Body
    const bodyY = y + lipHeight;
    const bodyHeight = height - lipHeight;

    const bodyGrad = ctx.createLinearGradient(x, bodyY, x + width, bodyY);
    bodyGrad.addColorStop(0, '#2e7d32');
    bodyGrad.addColorStop(0.2, '#66bb6a');
    bodyGrad.addColorStop(0.4, '#a5d6a7');
    bodyGrad.addColorStop(0.7, '#2e7d32');
    bodyGrad.addColorStop(1, '#1b5e20');

    ctx.fillStyle = bodyGrad;
    ctx.fillRect(x, bodyY, width, bodyHeight);

    ctx.strokeStyle = '#0d3813';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, bodyY, width, bodyHeight);
  }

  // Draw Golden Coin (Animated 4 frames)
  drawCoin(ctx, x, y, width, height, frame) {
    ctx.save();
    ctx.translate(x + width / 2, y + height / 2);

    // Width scale based on spin frame
    const angle = (frame * Math.PI / 4) % Math.PI;
    const xRatio = Math.abs(Math.cos(angle)) * 0.7 + 0.3;

    ctx.scale(xRatio, 1);

    // Outer gold rim
    ctx.fillStyle = '#ffb300';
    ctx.beginPath();
    ctx.arc(0, 0, width / 2, 0, Math.PI * 2);
    ctx.fill();

    // Inner bright gold
    ctx.fillStyle = '#fff176';
    ctx.beginPath();
    ctx.arc(0, 0, width / 2 - 3, 0, Math.PI * 2);
    ctx.fill();

    // Center vertical groove
    ctx.fillStyle = '#e65100';
    ctx.fillRect(-1.5, -width / 2 + 5, 3, width - 10);

    ctx.restore();
  }

  // Draw Flag & Pole (Meta / Goal)
  drawFlagPole(ctx, x, y, height, flagProgress = 0) {
    ctx.save();
    // 1. Base pedestal
    ctx.fillStyle = '#424242';
    ctx.fillRect(x - 12, y + height - 16, 30, 16);
    ctx.fillStyle = '#757575';
    ctx.fillRect(x - 10, y + height - 16, 26, 4);

    // 2. Vertical pole (Metallic silver)
    ctx.fillStyle = '#b0bec5';
    ctx.fillRect(x, y, 6, height - 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 1, y, 2, height - 16);

    // 3. Golden ball finial on top
    ctx.fillStyle = '#ffd54f';
    ctx.beginPath();
    ctx.arc(x + 3, y - 4, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffde7';
    ctx.beginPath();
    ctx.arc(x + 1, y - 6, 3, 0, Math.PI * 2);
    ctx.fill();

    // 4. Moving Flag
    // flagProgress is 0 (top) to 1 (slid down to bottom)
    const currentFlagY = y + 8 + flagProgress * (height - 60);

    // Triangular / Swallowtail Flag
    ctx.fillStyle = '#e53935';
    ctx.beginPath();
    ctx.moveTo(x + 6, currentFlagY);
    ctx.lineTo(x + 40, currentFlagY + 14);
    ctx.lineTo(x + 6, currentFlagY + 28);
    ctx.closePath();
    ctx.fill();

    // Gold "G" on flag
    ctx.fillStyle = '#ffeb3b';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('G', x + 16, currentFlagY + 18);
    ctx.restore();
  }

  // Draw Castle / Fortress
  drawCastle(ctx, x, y, width, height) {
    ctx.save();
    // Main walls
    ctx.fillStyle = '#78909c';
    ctx.fillRect(x, y + 30, width, height - 30);

    // Wall texture / bricks
    ctx.fillStyle = '#546e7a';
    ctx.fillRect(x + 10, y + 45, 14, 8);
    ctx.fillRect(x + 40, y + 55, 14, 8);
    ctx.fillRect(x + 20, y + 85, 14, 8);

    // Crenellations (battlements on top)
    const crenWidth = width / 5;
    for (let i = 0; i < 5; i += 2) {
      ctx.fillRect(x + i * crenWidth, y + 10, crenWidth, 20);
    }

    // Doorway (Black arch)
    const doorW = 28;
    const doorH = 45;
    const doorX = x + width / 2 - doorW / 2;
    const doorY = y + height - doorH;

    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(doorX + doorW / 2, doorY + doorW / 2, doorW / 2, Math.PI, 0, false);
    ctx.lineTo(doorX + doorW, doorY + doorH);
    ctx.lineTo(doorX, doorY + doorH);
    ctx.closePath();
    ctx.fill();

    // Royal Banner above door
    ctx.fillStyle = '#c62828';
    ctx.fillRect(x + width / 2 - 16, y + 36, 32, 10);
    ctx.fillStyle = '#ffd54f';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('GEANE', x + width / 2, y + 44);
    ctx.restore();
  }

  // Draw Cloud
  drawCloud(ctx, x, y, size = 1) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(x, y, 16 * size, 0, Math.PI * 2);
    ctx.arc(x + 18 * size, y - 6 * size, 20 * size, 0, Math.PI * 2);
    ctx.arc(x + 40 * size, y, 16 * size, 0, Math.PI * 2);
    ctx.arc(x + 20 * size, y + 6 * size, 14 * size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Draw Bush / Hill decoration
  drawHill(ctx, x, y, width, height) {
    ctx.save();
    ctx.fillStyle = '#2e7d32';
    ctx.beginPath();
    ctx.arc(x + width / 2, y + height, width / 2, Math.PI, 0, false);
    ctx.fill();

    ctx.fillStyle = '#388e3c';
    ctx.beginPath();
    ctx.arc(x + width / 2, y + height, width / 2 - 6, Math.PI, 0, false);
    ctx.fill();
    ctx.restore();
  }

  // Draw Floating Score or Text
  drawFloatingText(ctx, text, x, y, alpha, color = '#ffd700') {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 14px "Press Start 2P", monospace, sans-serif';
    ctx.fillText(text, x + 1, y + 1);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.restore();
  }
}

// Global sprite renderer instance
const spriteRendererInstance = new SpriteRenderer();
if (typeof window !== 'undefined') {
  window.spriteRenderer = spriteRendererInstance;
  window.SpriteRenderer = SpriteRenderer;
}
if (typeof globalThis !== 'undefined') {
  globalThis.spriteRenderer = spriteRendererInstance;
  globalThis.SpriteRenderer = SpriteRenderer;
}
