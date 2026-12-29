export class Player {
  constructor(x = 220, y = 435) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.maxSpeed = 230;
    this.accel = 1600;
    this.friction = 1400;
    this.facing = 1; // 1 = right, -1 = left
    this.moveDir = 'right'; // 'left' | 'right' | 'up' | 'down'
    this.state = 'idle'; // 'idle' | 'walking' | 'hiding'
    this.animTime = 0;
    this.isHiding = false;
  }

  reset(x = 220, y = 435) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.moveDir = 'right';
    this.state = 'idle';
    this.animTime = 0;
    this.isHiding = false;
  }

  update(dt, keys, bounds) {
    this.animTime += dt;

    const hidingHeld = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyC');
    this.isHiding = hidingHeld;

    let inputX = 0;
    let inputY = 0;
    if (!this.isHiding) {
      if (keys.has('ArrowLeft') || keys.has('KeyA')) inputX -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) inputX += 1;
      if (keys.has('ArrowUp') || keys.has('KeyW')) inputY -= 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) inputY += 1;
    }

    // Normalize diagonal input
    if (inputX !== 0 && inputY !== 0) {
      const inv = 1 / Math.SQRT2;
      inputX *= inv;
      inputY *= inv;
    }

    // Smooth acceleration & friction
    if (inputX !== 0 || inputY !== 0) {
      const targetVx = inputX * this.maxSpeed;
      const targetVy = inputY * this.maxSpeed * 0.72; // slight perspective scaling on floor depth
      this.vx = this.approach(this.vx, targetVx, this.accel * dt);
      this.vy = this.approach(this.vy, targetVy, this.accel * dt);

      if (Math.abs(inputX) >= Math.abs(inputY)) {
        this.facing = inputX > 0 ? 1 : -1;
        this.moveDir = inputX > 0 ? 'right' : 'left';
      } else {
        this.moveDir = inputY > 0 ? 'down' : 'up';
      }
    } else {
      this.vx = this.approach(this.vx, 0, this.friction * dt);
      this.vy = this.approach(this.vy, 0, this.friction * dt);
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Movement boundaries clamped to the playable floor area
    this.x = Math.max(bounds.minX, Math.min(bounds.maxX, this.x));
    this.y = Math.max(bounds.minY, Math.min(bounds.maxY, this.y));

    if (this.x === bounds.minX && this.vx < 0) this.vx = 0;
    if (this.x === bounds.maxX && this.vx > 0) this.vx = 0;
    if (this.y === bounds.minY && this.vy < 0) this.vy = 0;
    if (this.y === bounds.maxY && this.vy > 0) this.vy = 0;

    const speed = Math.hypot(this.vx, this.vy);
    if (this.isHiding) {
      this.state = 'hiding';
    } else if (speed > 12) {
      this.state = 'walking';
    } else {
      this.state = 'idle';
    }
  }

  approach(current, target, maxDelta) {
    if (current < target) return Math.min(current + maxDelta, target);
    if (current > target) return Math.max(current - maxDelta, target);
    return target;
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Subtle depth scaling based on vertical floor position
    const depthScale = 0.9 + ((this.y - 385) / (500 - 385)) * 0.22;
    ctx.scale(depthScale, depthScale);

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
    const isFacingUp = this.moveDir === 'up' && isWalking;
    const speedRatio = isWalking ? Math.min(1, Math.hypot(this.vx, this.vy) / this.maxSpeed) : 0;

    const bob = isWalking
      ? Math.abs(Math.sin(t * 10.5)) * 3.5 * speedRatio
      : isHiding
      ? Math.sin(t * 2.5) * 1.2
      : Math.sin(t * 2.8) * 1.8;

    const crouchOffset = isHiding ? 18 : 0;
    const legSwing = isWalking ? Math.sin(t * 10.5) * 10 * speedRatio : 0;
    const armSwing = isWalking ? -Math.sin(t * 10.5) * 9 * speedRatio : 0;
    const scarfWave = Math.sin(t * (isWalking ? 11.5 : 3)) * (isWalking ? 6 * speedRatio : 2.5);

    ctx.globalAlpha = isHiding ? 0.78 : 1;

    // Legs
    ctx.lineCap = 'round';
    ctx.lineWidth = 7;
    if (isHiding) {
      ctx.strokeStyle = '#111827';
      ctx.beginPath();
      ctx.moveTo(-4, -18 + bob);
      ctx.lineTo(8, -10 + bob);
      ctx.lineTo(2, -1);
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(-2, -24 + bob);
      ctx.lineTo(-2 - legSwing, -2);
      ctx.stroke();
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

    // Glowing stealth visor (hidden slightly when facing up/away)
    if (!isFacingUp) {
      ctx.fillStyle = isHiding ? '#38bdf8' : '#f59e0b';
      ctx.beginPath();
      ctx.roundRect(2, headY - 3, 9, 4, 2);
      ctx.fill();
    }

    // Small state label above player when hiding
    if (isHiding) {
      ctx.scale(this.facing, 1);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#38bdf8';
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.fillText('HIDDEN', 0, headY - 20);
    }

    ctx.restore();
  }
}
