// world.js — builds one procedurally generated sector: its star, planets,
// derelict ships, anomalies, asteroid belt and home station, plus the
// discovery log and contract list the survey is measured against.
import { mulberry32, pickRandom, rangeRandom, rangeIntRandom } from './rng.js';

export const WORLD_WIDTH = 5200;
export const WORLD_HEIGHT = 3600;

const PLANET_TYPES = [
  { kind: 'Ocean World', base: '#2e7fd9', land: '#3fae6a', air: '#9fd4ff', yields: { fuel: 14, alloys: 6, exotic: 0 }, blurb: 'Blue seas under thin cloud. Algae mats rich in hydrocarbons.' },
  { kind: 'Desert World', base: '#d9a441', land: '#b5772e', air: '#f2d492', yields: { fuel: 6, alloys: 12, exotic: 0 }, blurb: 'Dune seas and buried ruins. Metal veins run just under the sand.' },
  { kind: 'Ice World', base: '#bfe6f2', land: '#7fb8d9', air: '#eaf7ff', yields: { fuel: 18, alloys: 4, exotic: 0 }, blurb: 'Frozen oceans of methane ice. Easy fuel, hard landings.' },
  { kind: 'Volcanic World', base: '#8a2f1d', land: '#e05a1f', air: '#ffb37a', yields: { fuel: 4, alloys: 16, exotic: 2 }, blurb: 'Lava flows and ash storms. Rare metals condense on the cooling rock.' },
  { kind: 'Gas Giant', base: '#c98f5a', land: '#8a5a33', air: '#f0c98f', yields: { fuel: 22, alloys: 2, exotic: 1 }, blurb: 'Banded storms the size of moons. Scoop hydrogen from the upper clouds.' },
  { kind: 'Jungle World', base: '#2f7d3a', land: '#7fb53a', air: '#bfe8a0', yields: { fuel: 10, alloys: 8, exotic: 3 }, blurb: 'Canopy without end. Bio-luminescent spores worth more than gold.' },
  { kind: 'Barren World', base: '#8d8d94', land: '#5d5d66', air: '#cfcfd6', yields: { fuel: 2, alloys: 18, exotic: 1 }, blurb: 'Cratered grey rock, airless and honest. Pure ore, no surprises.' },
];

const PLANET_NAMES = [
  'Tessell', 'Varkon', 'Ilyra', 'Ostro', 'Kelpie', 'Novera', 'Duskmere',
  'Pell', 'Sorrel', 'Umbra', 'Calyx', 'Rhon', 'Zephira', 'Marn', 'Tallow',
];

const DERELICT_NAMES = [
  'SSV Meridian', 'Freighter Kao-Lin', 'Surveyor Asha-9', 'Tugboat Brindle',
];

const ANOMALY_NAMES = [
  'The Whisper Signal', 'Gravity Knot', 'Choir of Static', 'The Cold Light',
];

/** Build a sector from a seed. Returns { star, bodies, station, asteroids, log, contracts, chartedTotal }. */
export function buildSector(seed) {
  const rng = mulberry32(seed);
  const star = {
    x: WORLD_WIDTH / 2 + rangeRandom(rng, -300, 300),
    y: WORLD_HEIGHT / 2 + rangeRandom(rng, -200, 200),
    radius: 150,
    name: 'Vela Prime',
  };

  const bodies = [];
  const usedNames = new Set();
  const takeName = (list) => {
    let name = pickRandom(rng, list);
    while (usedNames.has(name)) name = pickRandom(rng, list);
    usedNames.add(name);
    return name;
  };

  // Seven planets on wide orbits around the star.
  const planetCount = 7;
  for (let i = 0; i < planetCount; i++) {
    const angle = (i / planetCount) * Math.PI * 2 + rangeRandom(rng, -0.3, 0.3);
    const orbit = 520 + i * 210 + rangeRandom(rng, -60, 60);
    const type = PLANET_TYPES[i % PLANET_TYPES.length];
    const x = clamp(star.x + Math.cos(angle) * orbit, 220, WORLD_WIDTH - 220);
    const y = clamp(star.y + Math.sin(angle) * orbit, 220, WORLD_HEIGHT - 220);
    bodies.push({
      id: `planet-${i}`,
      kind: 'planet',
      name: takeName(PLANET_NAMES),
      type: type.kind,
      x, y,
      radius: rangeIntRandom(rng, 46, 78),
      color: type.base,
      land: type.land,
      air: type.air,
      blurb: type.blurb,
      yields: { ...type.yields },
      orbitAngle: angle,
      orbitRadius: orbit,
      orbitSpeed: rangeRandom(rng, 0.008, 0.02) * (rng() < 0.5 ? 1 : -1),
      moons: rangeIntRandom(rng, 0, 2),
      discovered: false,
      surveyed: false,
      detail: null,
    });
  }

  // Three derelict ships drifting between orbits.
  for (let i = 0; i < 3; i++) {
    const angle = rng() * Math.PI * 2;
    const orbit = rangeRandom(rng, 420, 1500);
    bodies.push({
      id: `derelict-${i}`,
      kind: 'derelict',
      name: takeName(DERELICT_NAMES),
      type: 'Derelict Ship',
      x: clamp(star.x + Math.cos(angle) * orbit, 200, WORLD_WIDTH - 200),
      y: clamp(star.y + Math.sin(angle) * orbit, 200, WORLD_HEIGHT - 200),
      radius: 34,
      color: '#9aa3ad',
      land: '#6b7280',
      air: '#d7dde3',
      blurb: 'Silent hull, cold reactors. Her manifest may still be aboard.',
      yields: { fuel: rangeIntRandom(rng, 4, 10), alloys: rangeIntRandom(rng, 10, 18), exotic: rangeIntRandom(rng, 0, 2) },
      orbitAngle: angle,
      orbitRadius: orbit,
      orbitSpeed: rangeRandom(rng, 0.004, 0.01) * (rng() < 0.5 ? 1 : -1),
      moons: 0,
      discovered: false,
      surveyed: false,
      detail: null,
    });
  }

  // Two anomalies far out, worth the long burn.
  for (let i = 0; i < 2; i++) {
    const angle = rng() * Math.PI * 2;
    const orbit = rangeRandom(rng, 1500, 1850);
    bodies.push({
      id: `anomaly-${i}`,
      kind: 'anomaly',
      name: takeName(ANOMALY_NAMES),
      type: 'Anomaly',
      x: clamp(star.x + Math.cos(angle) * orbit, 200, WORLD_WIDTH - 200),
      y: clamp(star.y + Math.sin(angle) * orbit, 200, WORLD_HEIGHT - 200),
      radius: 30,
      color: '#b678f0',
      land: '#7c3fd4',
      air: '#e3c8ff',
      blurb: 'Instruments disagree about what this is. That is why it pays.',
      yields: { fuel: 2, alloys: 4, exotic: rangeIntRandom(rng, 6, 10) },
      orbitAngle: angle,
      orbitRadius: orbit,
      orbitSpeed: rangeRandom(rng, 0.01, 0.025) * (rng() < 0.5 ? 1 : -1),
      moons: 0,
      discovered: false,
      surveyed: false,
      detail: null,
    });
  }

  // Home station, parked just off the star's inner orbit.
  const station = {
    id: 'station',
    kind: 'station',
    name: 'Waystation Halcyon',
    type: 'Home Station',
    x: star.x - 380,
    y: star.y + 260,
    radius: 52,
    color: '#f2b544',
    discovered: true,
    surveyed: false,
    detail: 'Dock here to refuel: 2 credits per 10 fuel.',
  };

  // One asteroid belt: drifting rocks between two orbits.
  const asteroids = [];
  for (let i = 0; i < 90; i++) {
    const angle = rng() * Math.PI * 2;
    const orbit = rangeRandom(rng, 950, 1150);
    asteroids.push({
      x: star.x + Math.cos(angle) * orbit,
      y: star.y + Math.sin(angle) * orbit,
      radius: rangeRandom(rng, 5, 14),
      angle: rng() * Math.PI * 2,
      spin: rangeRandom(rng, -0.02, 0.02),
      drift: rangeRandom(rng, 0.02, 0.06),
    });
  }

  const chartedTotal = bodies.length;
  const log = [
    { text: `Survey ship SSV Kestrel launched from ${station.name}.`, tone: 'info' },
    { text: `Sector Vela Reach: ${chartedTotal} chartable sites await. Chart them all to complete the survey.`, tone: 'info' },
  ];

  const contracts = [
    { id: 'c1', text: 'Chart 3 sites (scan them)', reward: 25, done: false, check: (s) => s.discoveredCount >= 3 },
    { id: 'c2', text: 'Survey 2 planets', reward: 40, done: false, check: (s) => s.surveyedPlanets >= 2 },
    { id: 'c3', text: 'Recover exotic matter from an anomaly', reward: 60, done: false, check: (s) => s.cargo.exotic >= 6 },
    { id: 'c4', text: 'Complete the survey: chart 100% of the sector', reward: 120, done: false, check: (s) => s.surveyedCount >= chartedTotal },
  ];

  return { star, bodies, station, asteroids, chartedTotal, log, contracts };
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/** Move planets, derelicts and anomalies slowly along their orbits. */
export function driftBodies(sector, dt) {
  for (const body of sector.bodies) {
    body.orbitAngle += body.orbitSpeed * dt;
    body.x = clamp(sector.star.x + Math.cos(body.orbitAngle) * body.orbitRadius, 180, WORLD_WIDTH - 180);
    body.y = clamp(sector.star.y + Math.sin(body.orbitAngle) * body.orbitRadius, 180, WORLD_HEIGHT - 180);
  }
  for (const rock of sector.asteroids) {
    rock.angle += rock.spin * dt;
    rock.x += Math.cos(rock.angle) * rock.drift * dt;
    rock.y += Math.sin(rock.angle) * rock.drift * dt;
  }
}
