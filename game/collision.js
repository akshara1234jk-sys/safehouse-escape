/**
 * Axis-Aligned Bounding Box (AABB) overlap check.
 * @param {{x:number, y:number, w:number, h:number}} a
 * @param {{x:number, y:number, w:number, h:number}} b
 */
export function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

/**
 * Returns the player's foot-level bounding box for top-down/2.5D floor collision.
 */
export function getPlayerBounds(player) {
  const w = 28;
  const h = 16;
  return {
    x: player.x - w / 2,
    y: player.y - h / 2,
    w,
    h,
  };
}

/**
 * Resolves overlap between the player and a list of solid AABB rects
 * by pushing the player out along the axis of minimum penetration.
 */
export function resolveSolidCollisions(player, solids) {
  const halfW = 14;
  const halfH = 8;

  for (const s of solids) {
    const p = getPlayerBounds(player);
    if (!rectsOverlap(p, s)) continue;

    const overlapLeft = p.x + p.w - s.x;
    const overlapRight = s.x + s.w - p.x;
    const overlapTop = p.y + p.h - s.y;
    const overlapBottom = s.y + s.h - p.y;

    const minOverlapX = Math.min(overlapLeft, overlapRight);
    const minOverlapY = Math.min(overlapTop, overlapBottom);

    if (minOverlapX < minOverlapY) {
      if (overlapLeft < overlapRight) {
        player.x = s.x - halfW;
      } else {
        player.x = s.x + s.w + halfW;
      }
      player.vx = 0;
    } else {
      if (overlapTop < overlapBottom) {
        player.y = s.y - halfH;
      } else {
        player.y = s.y + s.h + halfH;
      }
      player.vy = 0;
    }
  }
}
