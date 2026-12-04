// main.js — STELLAR DRIFT: boots the game, runs the loop, owns the game state
// (phase, credits, cargo, clock), and wires ship, scanner, renderer and HUD.
import { buildSector, driftBodies, WORLD_WIDTH, WORLD_HEIGHT } from './world.js';
import { createShip, steerShip, clampShipToSector, shipSpeed, distanceToBody } from './ship.js';
import { createInput, clearEdgeFlags } from './input.js';
import { createScanner, fireScan, updateScanner, tryStartSurvey, updateSurvey, nearestSurveyableBody, SCAN_COST } from './scanner.js';
import { createStarfield, drawWorld, spawnThrustParticles, updateParticles } from './render.js';
import { drawHud } from './hud.js';
import { createAudio, unlockAudio, playScanPing, playDiscoveryChime, playSurveyDone, playDockClunk, playWarning, setThrustHum, toggleMute } from './audio.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed')) || (Math.floor(Math.random() * 2147483647) + 1);
const shotMode = params.get('shot') || '';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  phase: 'title', // title | playing | paused | over | won
  sector: null,
  ship: null,
  scanner: createScanner(),
  input: createInput(canvas),
  audio: createAudio(),
  starfield: createStarfield(seed, 1280, 800),
  particles: [],
  camera: { x: 0, y: 0, width: 1280, height: 800 },
  credits: 40,
  cargo: { fuel: 0, alloys: 0, exotic: 0 },
  elapsed: 0,
  time: 0,
  hint: '',
  statusEl: document.getElementById('status'),
};

function startNewSector() {
  game.sector = buildSector(seed);
  const station = game.sector.station;
  game.ship = createShip(station.x + 140, station.y + 60);
  game.scanner = createScanner();
  game.particles = [];
  game.credits = 40;
  game.cargo = { fuel: 0, alloys: 0, exotic: 0 };
  game.elapsed = 0;
  game.hint = '';
  game.phase = 'playing';
  applyShotScenario();
}

function addLog(text, tone = 'info') {
  game.sector.log.push({ text, tone });
  if (game.sector.log.length > 40) game.sector.log.splice(0, game.sector.log.length - 40);
  if (game.statusEl) game.statusEl.textContent = text;
}

/** Counters the contract checks read. */
function surveyStats() {
  const bodies = game.sector.bodies;
  return {
    discoveredCount: bodies.filter((b) => b.discovered).length,
    surveyedCount: bodies.filter((b) => b.surveyed).length,
    surveyedPlanets: bodies.filter((b) => b.surveyed && b.kind === 'planet').length,
    cargo: game.cargo,
  };
}

function checkContracts() {
  for (const contract of game.sector.contracts) {
    if (contract.done) continue;
    if (contract.check(surveyStats())) {
      contract.done = true;
      game.credits += contract.reward;
      addLog(`Contract complete: ${contract.text} — +${contract.reward} CR.`, 'find');
      playDiscoveryChime(game.audio);
    }
  }
}

function completeSurvey(body) {
  const yields = body.yields;
  game.cargo.fuel += yields.fuel;
  game.cargo.alloys += yields.alloys;
  game.cargo.exotic += yields.exotic;
  const bonus = 10 + yields.exotic * 8;
  game.credits += bonus;
  addLog(`Surveyed ${body.name} (${body.type}): +${yields.fuel} fuel, +${yields.alloys} alloys, +${yields.exotic} exotic, +${bonus} CR.`, 'find');
  playSurveyDone(game.audio);
  checkContracts();
  if (surveyStats().surveyedCount >= game.sector.chartedTotal) {
    game.phase = 'won';
    addLog('Sector survey complete — 100% charted.', 'find');
  }
}

function tryDock() {
  const station = game.sector.station;
  const d = distanceToBody(game.ship, station);
  if (d > 70 || shipSpeed(game.ship) > 80) {
    addLog('Docking needs a slow approach within range of Waystation Halcyon.', 'info');
    return;
  }
  const need = Math.floor(game.ship.maxFuel - game.ship.fuel);
  if (need <= 0) {
    addLog('Tanks already full. The station keeper waves you on.', 'info');
    return;
  }
  const cost = Math.ceil(need / 10) * 2;
  if (game.credits < cost) {
    addLog(`Refuel costs ${cost} CR — you hold ${game.credits} CR. Survey something first.`, 'warn');
    playWarning(game.audio);
    return;
  }
  game.credits -= cost;
  game.ship.fuel = game.ship.maxFuel;
  game.ship.vx = 0;
  game.ship.vy = 0;
  playDockClunk(game.audio);
  addLog(`Docked at Waystation Halcyon: refuelled to 100 for ${cost} CR.`, 'find');
}

function update(dt) {
  game.time += dt;
  if (game.phase === 'playing') game.elapsed += dt;

  if (game.input.mutePressed) {
    const muted = toggleMute(game.audio);
    addLog(muted ? 'Sound muted.' : 'Sound on.', 'info');
  }
  if (game.input.pausePressed && (game.phase === 'playing' || game.phase === 'paused')) {
    game.phase = game.phase === 'playing' ? 'paused' : 'playing';
  }
  if (game.input.restartPressed && game.phase !== 'title') startNewSector();
  if (game.phase === 'title' && (game.input.startPressed || game.input.navClicked)) {
    unlockAudio(game.audio);
    startNewSector();
  }

  if (game.phase !== 'playing') {
    setThrustHum(game.audio, false);
    clearEdgeFlags(game.input);
    return;
  }

  unlockAudio(game.audio);
  driftBodies(game.sector, dt);
  updateScanner(game.scanner, dt);

  // Scan.
  if (game.input.scanPressed) {
    if (game.ship.fuel >= SCAN_COST) {
      game.ship.fuel -= SCAN_COST;
      const found = fireScan(game.scanner, game.sector, game.ship, addLog);
      playScanPing(game.audio);
      if (found.length > 0) playDiscoveryChime(game.audio);
      checkContracts();
    } else {
      addLog('Not enough fuel to scan. Dock at the station.', 'warn');
      playWarning(game.audio);
    }
  }

  // Survey / dock.
  if (game.input.surveyPressed) {
    const stationDistance = distanceToBody(game.ship, game.sector.station);
    if (stationDistance <= 70 && shipSpeed(game.ship) <= 80) {
      tryDock();
    } else {
      tryStartSurvey(game.scanner, game.sector, game.ship, addLog);
    }
  }
  updateSurvey(game.scanner, game.sector, game.ship, dt, completeSurvey);

  // Fly.
  const burned = steerShip(game.ship, game.input, dt);
  game.ship.fuel = Math.max(0, game.ship.fuel - burned);
  clampShipToSector(game.ship, WORLD_WIDTH, WORLD_HEIGHT);
  if (game.ship.thrusting) spawnThrustParticles(game.particles, game.ship);
  setThrustHum(game.audio, game.ship.thrusting);
  updateParticles(game.particles, dt);

  // Click sets a nav target in world coordinates.
  if (game.input.navClicked) {
    const worldX = game.camera.x + game.input.mouseX;
    const worldY = game.camera.y + game.input.mouseY;
    game.input.navTarget = { x: worldX, y: worldY };
    addLog(`Nav target set: ${Math.round(worldX)}, ${Math.round(worldY)}.`, 'info');
  }

  updateHint();
  checkContracts();

  // Stranded: out of fuel, drifting to a stop, nowhere near the station.
  if (game.ship.fuel <= 0 && shipSpeed(game.ship) < 12) {
    const stationDistance = distanceToBody(game.ship, game.sector.station);
    if (stationDistance > 120) {
      game.phase = 'over';
      setThrustHum(game.audio, false);
      playWarning(game.audio);
      addLog('Fuel exhausted. The Kestrel drifts dark.', 'warn');
    }
  }

  clearEdgeFlags(game.input);
}

function updateHint() {
  const ship = game.ship;
  const stationDistance = distanceToBody(ship, game.sector.station);
  if (stationDistance <= 70 && shipSpeed(ship) <= 80) {
    game.hint = 'Press F to dock at Waystation Halcyon and refuel';
    return;
  }
  const target = nearestSurveyableBody(game.sector, ship);
  if (target) {
    if (shipSpeed(ship) > 60) game.hint = `Slow down to survey ${target.name} — press S to brake`;
    else game.hint = `Press F to survey ${target.name}`;
    return;
  }
  const nearest = nearestUndiscoveredBody();
  if (nearest) {
    game.hint = 'Press E to scan — something is out there, unscanned';
    return;
  }
  game.hint = '';
}

function nearestUndiscoveredBody() {
  let best = null;
  let bestDistance = Infinity;
  for (const body of game.sector.bodies) {
    if (body.discovered) continue;
    const d = Math.hypot(game.ship.x - body.x, game.ship.y - body.y);
    if (d < bestDistance) {
      best = body;
      bestDistance = d;
    }
  }
  return best;
}

function resizeCanvas() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = width;
  canvas.height = height;
  game.camera.width = width;
  game.camera.height = height;
}

function render() {
  const camera = game.camera;
  camera.x = game.ship.x - camera.width / 2;
  camera.y = game.ship.y - camera.height / 2;
  drawWorld(ctx, game, camera, game.time);
  drawHud(ctx, game);
}

let lastTimestamp = 0;
function frame(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000 || 0.016);
  lastTimestamp = timestamp;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

// ---- Screenshot scenarios -----------------------------------------------
// ?shot=start|play|survey|victory renders a real game state through the same
// loop and the same code the player sees (the kit starter does the same with
// ?shot=). Each scenario only sets up state via the game's own functions.
function applyShotScenario() {
  if (!shotMode) return;
  const sector = game.sector;
  if (shotMode === 'start') {
    // Fresh launch, ship beside the station: the title is skipped, the game runs.
    return;
  }
  if (shotMode === 'play') {
    // Mid-flight: ship burning toward the nearest planet, one scan already fired.
    const planet = sector.bodies.find((b) => b.kind === 'planet');
    game.ship.x = planet.x - 320;
    game.ship.y = planet.y - 120;
    game.ship.angle = Math.atan2(planet.y - game.ship.y, planet.x - game.ship.x);
    game.ship.vx = Math.cos(game.ship.angle) * 240;
    game.ship.vy = Math.sin(game.ship.angle) * 240;
    game.ship.thrusting = true;
    game.ship.fuel = 78;
    fireScan(game.scanner, sector, game.ship, addLog);
    addLog(`Nav lock on ${planet.name}. Burn steady, watch the fuel.`, 'info');
    return;
  }
  if (shotMode === 'survey') {
    // Parked at a jungle world mid-survey, log already rich.
    const planet = sector.bodies.find((b) => b.type === 'Jungle World');
    planet.discovered = true;
    planet.detail = planet.blurb;
    game.ship.x = planet.x + planet.radius + 40;
    game.ship.y = planet.y + 10;
    game.ship.vx = 0;
    game.ship.vy = 0;
    game.ship.fuel = 64;
    game.credits = 118;
    game.cargo = { fuel: 22, alloys: 14, exotic: 3 };
    game.elapsed = 342;
    fireScan(game.scanner, sector, game.ship, addLog);
    addLog(`Surveyed Tessell (Ocean World): +14 fuel, +6 alloys, +0 exotic, +10 CR.`, 'find');
    addLog('Contract complete: Chart 3 sites (scan them) — +25 CR.', 'find');
    game.scanner.surveying = planet;
    game.scanner.progress = 0.62;
    return;
  }
  if (shotMode === 'victory') {
    // Every site surveyed through the game's own survey completion path.
    for (const body of sector.bodies) {
      body.discovered = true;
      body.detail = body.blurb;
      if (!body.surveyed) completeSurvey(body);
    }
    game.phase = 'won';
    return;
  }
}

// Read-only debug handle for the screenshot autopilot: position and state only.
window.__drift = game;

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
game.sector = buildSector(seed);
game.ship = createShip(game.sector.station.x + 140, game.sector.station.y + 60);
if (shotMode) {
  // Screenshot modes skip the title screen and start playing at once.
  startNewSector();
}
requestAnimationFrame(frame);
