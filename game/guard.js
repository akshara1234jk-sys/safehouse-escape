import { rectsOverlap } from './collision.js';

/**
 * Updates a patrolling guard along a predictable route with brief turning pauses
 * and AABB collision detection around walls and furniture.
 */
export function updateGuardAI(guard, dt, solids) {
  // Ensure default waypoints exist for simple horizontal patrols
  if (!guard.waypoints || guard.waypoints.length === 0) {
    guard.waypoints = [
      { x: guard.minX, y: guard.y },
      { x: guard.maxX - guard.w, y: guard.y },
    ];
    guard.waypointIndex = guard.dir >= 0 ? 1 : 0;
  }

  if (guard.pauseTimer === undefined) guard.pauseTimer = 0;

  // Brief turning pause at each patrol waypoint
  if (guard.pauseTimer > 0) {
    guard.pauseTimer -= dt;
    return;
  }

  const target = guard.waypoints[guard.waypointIndex];
  const dx = target.x - guard.x;
  const dy = target.y - guard.y;
  const dist = Math.hypot(dx, dy);

  if (dist < 4) {
    guard.x = target.x;
    guard.y = target.y;
    guard.waypointIndex = (guard.waypointIndex + 1) % guard.waypoints.length;
    guard.pauseTimer = guard.turnDelay ?? 0.65;

    const nextTarget = guard.waypoints[guard.waypointIndex];
    if (Math.abs(nextTarget.x - guard.x) > 1) {
      guard.dir = nextTarget.x >= guard.x ? 1 : -1;
    }
    return;
  }

  const stepX = (dx / dist) * guard.speed * dt;
  const stepY = (dy / dist) * guard.speed * dt;

  if (Math.abs(dx) > 1) {
    guard.dir = dx >= 0 ? 1 : -1;
  }

  const prevX = guard.x;
  const prevY = guard.y;

  guard.x += stepX;
  guard.y += stepY;

  // Check collision against walls and furniture
  const hitSolid = solids.some((s) => rectsOverlap(guard, s));
  if (hitSolid) {
    guard.x = prevX;
    guard.y = prevY;
    // Turn around / skip to the next waypoint cleanly
    guard.waypointIndex = (guard.waypointIndex + 1) % guard.waypoints.length;
    guard.dir *= -1;
    guard.pauseTimer = 0.45;
  }
}
