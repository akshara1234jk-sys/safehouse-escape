export class Player {
  constructor(x = 220, y = 415) {
    this.x = x;
    this.y = y;
    this.speed = 210;
    this.facing = 1; // 1 = right, -1 = left
    this.state = 'idle'; // 'idle' | 'walking' | 'hiding'
    this.animTime = 0;
    this.isHiding = false;
  }

  reset(x = 220, y = 415) {
    this.x = x;
    this.y = y;
    this.facing = 1;
    this.state = 'idle';
    this.animTime = 0;
    this.isHiding = false;
  }

  update(dt, keys, bounds) {
    this.animTime += dt;

    const hidingHeld = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyC');
    this.isHiding = hidingHeld;

    let moveX = 0;
    if (!this.isHiding) {
      if (keys.has('ArrowLeft') || keys.has('KeyA')) moveX -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) moveX += 1;
    }

    if (this.isHiding) {
      this.state = 'hiding';
    } else if (moveX !== 0) {
      this.state = 'walking';
      this.facing = moveX;
      this.x += moveX * this.speed * dt;
      this.x = Math.max(bounds.minX, Math.min(bounds.maxX, this.x));
    } else {
      this.state = 'idle';
    }
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Ground shadow
    const shadowW = this.state === 'hiding' ? 30 : 22;
    const shadowH = this.state === 'hiding' ? 8 : 6;
    ctx.fillStyle = this.state === 'hiding' ? 'rgba(0, 0, 0, 0.65)' : 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 2, shadowW, shadowH, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stealth shadow ring when hiding
    if (this.state === 'hiding') {
      const pulse = 0.55 + Math.sin(this.animTime * 4) * 0.2;
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.45 * pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 2, 34, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.scale(this.facing, 1);

    const t = this.animTime;
    const isWalking = this.state === 'walking';
    const isHiding = this.state === 'hiding';

    const bob = isWalking
      ? Math.abs(Math.sin(t * 10)) * 3.5
      : isHiding
      ? Math.sin(t * 2.5) * 1.2
      : Math.sin(t * 2.8) * 1.8;

    const crouchOffset = isHiding ? 18 : 0;
    const legSwing = isWalking ? Math.sin(t * 10) * 10 : 0;
    const armSwing = isWalking ? -Math.sin(t * 10) * 9 : 0;
    const scarfWave = Math.sin(t * (isWalking ? 11 : 3)) * (isWalking ? 6 : 2.5);

    ctx.globalAlpha = isHiding ? 0.78 : 1;

    // Legs
    ctx.lineCap = 'round';
    ctx.lineWidth = 7;
    if (isHiding) {
      // Crouched knees tucked close
      ctx.strokeStyle = '#111827';
      ctx.beginPath();
      ctx.moveTo(-4, -18 + bob);
      ctx.lineTo(8, -10 + bob);
      ctx.lineTo(2, -1);
      ctx.stroke();
    } else {
      // Back leg
      ctx.strokeStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(-2, -24 + bob);
      ctx.lineTo(-2 - legSwing, -2);
      ctx.stroke();
      // Front leg
      ctx.strokeStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(2, -24 + bob);
      ctx.lineTo(2 + legSwing, -2);
      ctx.stroke();
    }

    // Back arm
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, -48 + crouchOffset + bob);
    ctx.lineTo(-4 - armSwing, -30 + crouchOffset + bob);
    ctx.stroke();

    // Scarf / tactical collar tail
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-4, -52 + crouchOffset + bob);
    ctx.quadraticCurveTo(
      -18,
      -49 + crouchOffset + bob + scarfWave * 0.5,
      -26,
      -42 + crouchOffset + bob + scarfWave
    );
    ctx.stroke();

    // Torso (tactical coat)
    ctx.fillStyle = isHiding ? '#111827' : '#1f2937';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-10, -54 + crouchOffset + bob);
    ctx.lineTo(10, -54 + crouchOffset + bob);
    ctx.lineTo(13, -22 + crouchOffset * 0.5 + bob);
    ctx.lineTo(-13, -22 + crouchOffset * 0.5 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Amber belt accent
    ctx.fillStyle = '#d97706';
    ctx.fillRect(-11, -30 + crouchOffset * 0.6 + bob, 22, 3);

    // Front arm
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(2, -48 + crouchOffset + bob);
    ctx.lineTo(6 + armSwing, -30 + crouchOffset + bob);
    ctx.stroke();

    // Head / hood
    const headY = -66 + crouchOffset + bob;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, headY, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Glowing stealth visor
    ctx.fillStyle = isHiding ? '#38bdf8' : '#f59e0b';
    ctx.beginPath();
    ctx.roundRect(2, headY - 3, 9, 4, 2);
    ctx.fill();

    // Small state label above player when hiding
    if (isHiding) {
      ctx.scale(this.facing, 1); // unflip text
      ctx.textAlign = 'center';
      ctx.fillStyle = '#38bdf8';
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.fillText('HIDDEN', 0, headY - 20);
    }

    ctx.restore();
  }
}
