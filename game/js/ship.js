// ship.js — the survey ship: Newtonian thrust, drift, fuel burn and docking.
export function createShip(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2, // nose up
    fuel: 100,
    maxFuel: 100,
    thrusting: false,
    braking: false,
    docked: false,
    // Thrust power in world units per second squared.
    thrustPower: 260,
    turnSpeed: 3.4,
    // Soft speed cap so the ship never outruns the camera.
    maxSpeed: 420,
  };
}

/** Rotate and thrust the ship from the current input. Returns fuel burned this tick. */
export function steerShip(ship, input, dt) {
  ship.thrusting = false;
  ship.braking = false;
  if (ship.docked) return 0;

  let burned = 0;
  if (input.left) ship.angle -= ship.turnSpeed * dt;
  if (input.right) ship.angle += ship.turnSpeed * dt;

  if (input.thrust) {
    ship.vx += Math.cos(ship.angle) * ship.thrustPower * dt;
    ship.vy += Math.sin(ship.angle) * ship.thrustPower * dt;
    ship.thrusting = true;
    burned = 2.6 * dt;
  }
  if (input.brake) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 1) {
      const damp = Math.max(0, 1 - 2.2 * dt);
      ship.vx *= damp;
      ship.vy *= damp;
      ship.braking = true;
      burned = 1.2 * dt;
    }
  }

  // Cap speed, then integrate position. No friction in space: drift is real.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > ship.maxSpeed) {
    ship.vx = (ship.vx / speed) * ship.maxSpeed;
    ship.vy = (ship.vy / speed) * ship.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  return burned;
}

/** Keep the ship inside the sector; bounce softly off the chart edge. */
export function clampShipToSector(ship, width, height) {
  const margin = 40;
  if (ship.x < margin) { ship.x = margin; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > width - margin) { ship.x = width - margin; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < margin) { ship.y = margin; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > height - margin) { ship.y = height - margin; ship.vy = -Math.abs(ship.vy) * 0.5; }
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

/** Distance from the ship to a body, surface to hull. */
export function distanceToBody(ship, body) {
  return Math.hypot(ship.x - body.x, ship.y - body.y) - body.radius;
}
