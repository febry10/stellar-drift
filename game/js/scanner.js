// scanner.js — the survey scanner: a pulse that reveals nearby sites, and the
// survey channel that turns a close, slow approach into resources and a log entry.
export const SCAN_RANGE = 760;
export const SCAN_COST = 1;
export const SURVEY_RANGE = 90;
export const SURVEY_TIME = 3;

export function createScanner() {
  return {
    pulse: null, // { x, y, radius, maxRadius } while a scan ring expands
    surveying: null, // body being surveyed, while the channel runs
    progress: 0, // 0..1 survey channel progress
    cooldown: 0,
  };
}

/** Fire a scan pulse from the ship. Returns the bodies it newly discovered. */
export function fireScan(scanner, sector, ship, addLog) {
  if (scanner.cooldown > 0 || ship.fuel < SCAN_COST) return [];
  scanner.cooldown = 0.6;
  scanner.pulse = { x: ship.x, y: ship.y, radius: 20, maxRadius: SCAN_RANGE };
  const found = [];
  for (const body of sector.bodies) {
    if (body.discovered) continue;
    const d = Math.hypot(ship.x - body.x, ship.y - body.y);
    if (d <= SCAN_RANGE) {
      body.discovered = true;
      body.detail = body.blurb;
      found.push(body);
      addLog(`Scan contact: ${body.name} — ${body.type}.`, 'find');
    }
  }
  const stationDistance = Math.hypot(ship.x - sector.station.x, ship.y - sector.station.y);
  if (stationDistance <= SCAN_RANGE && !sector.station.discovered) {
    sector.station.discovered = true;
  }
  if (found.length === 0) addLog('Scan sweep: nothing new in range.', 'info');
  return found;
}

/** Advance the scan ring and cooldown. */
export function updateScanner(scanner, dt) {
  if (scanner.cooldown > 0) scanner.cooldown -= dt;
  if (scanner.pulse) {
    scanner.pulse.radius += 900 * dt;
    if (scanner.pulse.radius >= scanner.pulse.maxRadius) scanner.pulse = null;
  }
}

/** Begin a survey channel on a body, or null when the ship is not in range. */
export function tryStartSurvey(scanner, sector, ship, addLog) {
  if (scanner.surveying) return null;
  const target = nearestSurveyableBody(sector, ship);
  if (!target) {
    addLog('No site in survey range. Fly closer and slow down.', 'info');
    return null;
  }
  if (shipSpeedOf(ship) > 60) {
    addLog(`Too fast to survey ${target.name}. Brake to under 60 m/s.`, 'warn');
    return null;
  }
  scanner.surveying = target;
  scanner.progress = 0;
  addLog(`Surveying ${target.name}… hold position.`, 'info');
  return target;
}

export function nearestSurveyableBody(sector, ship) {
  let best = null;
  let bestDistance = Infinity;
  for (const body of sector.bodies) {
    if (!body.discovered || body.surveyed) continue;
    const d = Math.hypot(ship.x - body.x, ship.y - body.y) - body.radius;
    if (d < SURVEY_RANGE && d < bestDistance) {
      best = body;
      bestDistance = d;
    }
  }
  return best;
}

/**
 * Advance an active survey channel. Returns the finished body (or null).
 * Moving out of range or speeding up breaks the channel.
 */
export function updateSurvey(scanner, sector, ship, dt, onComplete) {
  const target = scanner.surveying;
  if (!target) return null;
  const d = Math.hypot(ship.x - target.x, ship.y - target.y) - target.radius;
  if (d > SURVEY_RANGE + 40 || shipSpeedOf(ship) > 90) {
    scanner.surveying = null;
    scanner.progress = 0;
    return null;
  }
  scanner.progress += dt / SURVEY_TIME;
  if (scanner.progress >= 1) {
    scanner.surveying = null;
    scanner.progress = 0;
    onComplete(target); // completeSurvey marks the body surveyed.
    return target;
  }
  return null;
}

function shipSpeedOf(ship) {
  return Math.hypot(ship.vx, ship.vy);
}
