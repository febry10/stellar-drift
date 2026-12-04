// render.js — draws the sector: starfield, nebula, star, planets, derelicts,
// anomalies, station, asteroids, the ship with its thrust flame, and particles.
import { mulberry32 } from './rng.js';

export function createStarfield(seed, width, height) {
  const rng = mulberry32(seed ^ 0x9e3779b9);
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({
      x: rng() * width,
      y: rng() * height,
      size: 0.6 + rng() * 1.8,
      twinkle: rng() * Math.PI * 2,
      hue: rng() < 0.7 ? '#ffffff' : rng() < 0.5 ? '#cfe4ff' : '#ffe9c4',
    });
  }
  const nebulae = [];
  for (let i = 0; i < 7; i++) {
    nebulae.push({
      x: rng() * width,
      y: rng() * height,
      radius: 380 + rng() * 520,
      color: ['rgba(84,60,160,0.16)', 'rgba(24,90,120,0.15)', 'rgba(140,50,90,0.13)', 'rgba(40,110,80,0.12)'][i % 4],
    });
  }
  return { stars, nebulae };
}

export function drawWorld(ctx, game, camera, time) {
  const { sector, particles } = game;
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, camera.width, camera.height);

  // Nebula wash, drawn in world space so it stays put as the camera moves.
  for (const nebula of game.starfield.nebulae) {
    const sx = nebula.x - camera.x;
    const sy = nebula.y - camera.y;
    if (sx < -nebula.radius || sx > camera.width + nebula.radius) continue;
    if (sy < -nebula.radius || sy > camera.height + nebula.radius) continue;
    const gradient = ctx.createRadialGradient(sx, sy, 0, sx, sy, nebula.radius);
    gradient.addColorStop(0, nebula.color);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(sx - nebula.radius, sy - nebula.radius, nebula.radius * 2, nebula.radius * 2);
  }

  // Parallax starfield: two layers drifting at different rates.
  drawStarLayer(ctx, game.starfield.stars, camera, 0.35, time, 0);
  drawStarLayer(ctx, game.starfield.stars, camera, 0.7, time, 210);

  drawOrbitRings(ctx, sector, camera);
  drawStar(ctx, sector.star, camera, time);
  drawStation(ctx, sector.station, camera, time);
  drawAsteroids(ctx, sector.asteroids, camera);
  for (const body of sector.bodies) drawBody(ctx, body, camera, time, game);
  drawParticles(ctx, particles, camera);
  drawScanPulse(ctx, game.scanner, camera);
  drawShip(ctx, game.ship, camera, time);
  drawNavLine(ctx, game);
}

function drawStarLayer(ctx, stars, camera, parallax, time, offset) {
  ctx.save();
  for (const star of stars) {
    const sx = (((star.x - camera.x * parallax + offset) % 5200) + 5200) % 5200 - camera.x * 0 + (camera.width / 2 - 2600) * 0;
    // Parallax position: wrap the starfield across the viewport.
    const px = wrap(star.x * 1 - camera.x * parallax, -50, camera.width + 50);
    const py = wrap(star.y - camera.y * parallax, -50, camera.height + 50);
    void sx;
    const alpha = 0.55 + 0.45 * Math.sin(time * 1.7 + star.twinkle);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = star.hue;
    ctx.fillRect(px, py, star.size, star.size);
  }
  ctx.restore();
}

function wrap(value, min, max) {
  const span = max - min;
  return ((((value - min) % span) + span) % span) + min;
}

function drawOrbitRings(ctx, sector, camera) {
  ctx.save();
  ctx.strokeStyle = 'rgba(120,150,200,0.10)';
  ctx.lineWidth = 1;
  for (const body of sector.bodies) {
    if (body.kind !== 'planet') continue;
    ctx.beginPath();
    ctx.arc(sector.star.x - camera.x, sector.star.y - camera.y, body.orbitRadius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStar(ctx, star, camera, time) {
  const sx = star.x - camera.x;
  const sy = star.y - camera.y;
  const pulse = 1 + 0.03 * Math.sin(time * 2);
  const gradient = ctx.createRadialGradient(sx, sy, 0, sx, sy, star.radius * 2.4 * pulse);
  gradient.addColorStop(0, 'rgba(255,244,200,0.95)');
  gradient.addColorStop(0.25, 'rgba(255,200,90,0.55)');
  gradient.addColorStop(0.6, 'rgba(255,140,40,0.14)');
  gradient.addColorStop(1, 'rgba(255,120,20,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(sx, sy, star.radius * 2.4 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(sx, sy, star.radius * 0.62, 0, Math.PI * 2);
  ctx.fill();
  drawLabel(ctx, star.name, sx, sy - star.radius - 14, '#ffe9a8');
}

function drawStation(ctx, station, camera, time) {
  const sx = station.x - camera.x;
  const sy = station.y - camera.y;
  if (sx < -120 || sx > camera.width + 120 || sy < -120 || sy > camera.height + 120) return;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(time * 0.15);
  // Ring station with four spokes and a hub.
  ctx.strokeStyle = '#f2b544';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
    ctx.lineTo(Math.cos(a) * 34, Math.sin(a) * 34);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawLabel(ctx, station.name, sx, sy - 52, '#f2b544');
  drawLabel(ctx, 'DOCK: press F', sx, sy + 62, '#9fb4d8');
}

function drawAsteroids(ctx, asteroids, camera) {
  ctx.save();
  ctx.fillStyle = '#7d7468';
  for (const rock of asteroids) {
    const sx = rock.x - camera.x;
    const sy = rock.y - camera.y;
    if (sx < -30 || sx > camera.width + 30 || sy < -30 || sy > camera.height + 30) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rock.angle);
    ctx.beginPath();
    ctx.moveTo(-rock.radius, -rock.radius * 0.4);
    ctx.lineTo(-rock.radius * 0.3, -rock.radius);
    ctx.lineTo(rock.radius, -rock.radius * 0.5);
    ctx.lineTo(rock.radius * 0.7, rock.radius * 0.7);
    ctx.lineTo(-rock.radius * 0.6, rock.radius * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawBody(ctx, body, camera, time, game) {
  const sx = body.x - camera.x;
  const sy = body.y - camera.y;
  if (sx < -160 || sx > camera.width + 160 || sy < -160 || sy > camera.height + 160) return;

  if (body.kind === 'anomaly') {
    drawAnomaly(ctx, body, sx, sy, time);
  } else if (body.kind === 'derelict') {
    drawDerelict(ctx, body, sx, sy, time);
  } else {
    drawPlanet(ctx, body, sx, sy, time);
  }

  // Undiscovered sites show only a faint question mark until scanned.
  if (!body.discovered) {
    ctx.save();
    ctx.globalAlpha = 0.8 + 0.2 * Math.sin(time * 3);
    ctx.fillStyle = '#cdd8ea';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('?', sx, sy - body.radius - 12);
    ctx.restore();
    return;
  }

  drawLabel(ctx, body.name, sx, sy - body.radius - 12, body.discovered ? '#e8eef7' : '#9fb4d8');
  if (body.surveyed) {
    ctx.save();
    ctx.strokeStyle = '#58d68d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, body.radius + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#58d68d';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('✓ SURVEYED', sx, sy + body.radius + 24);
    ctx.restore();
  } else if (game.scanner.surveying === body) {
    const pct = Math.round(game.scanner.progress * 100);
    ctx.save();
    ctx.strokeStyle = '#58d68d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, body.radius + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * game.scanner.progress);
    ctx.stroke();
    ctx.fillStyle = '#bff5d2';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`SURVEYING ${pct}%`, sx, sy + body.radius + 24);
    ctx.restore();
  }
  void game;
}

function drawPlanet(ctx, body, sx, sy, time) {
  // Atmosphere glow.
  const glow = ctx.createRadialGradient(sx, sy, body.radius * 0.7, sx, sy, body.radius * 1.45);
  glow.addColorStop(0, body.air + '00');
  glow.addColorStop(0.7, body.air + '22');
  glow.addColorStop(1, body.air + '00');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, body.radius * 1.45, 0, Math.PI * 2);
  ctx.fill();

  // Body with bands and surface patches.
  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, sy, body.radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = body.color;
  ctx.fillRect(sx - body.radius, sy - body.radius, body.radius * 2, body.radius * 2);
  ctx.fillStyle = body.land;
  for (let i = 0; i < 4; i++) {
    const bandY = sy - body.radius + ((i + 0.5) / 4) * body.radius * 2;
    const wobble = Math.sin(time * 0.3 + i * 2.1) * 4;
    ctx.beginPath();
    ctx.ellipse(sx + wobble, bandY, body.radius * 0.95, body.radius * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Moons.
  for (let i = 0; i < body.moons; i++) {
    const angle = time * 0.4 + (i * Math.PI * 2) / Math.max(1, body.moons);
    const mx = sx + Math.cos(angle) * (body.radius + 22);
    const my = sy + Math.sin(angle) * (body.radius + 22);
    ctx.fillStyle = '#c9ced6';
    ctx.beginPath();
    ctx.arc(mx, my, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Night side shading.
  const shade = ctx.createLinearGradient(sx - body.radius, sy, sx + body.radius, sy);
  shade.addColorStop(0, 'rgba(0,0,10,0.35)');
  shade.addColorStop(0.5, 'rgba(0,0,10,0)');
  shade.addColorStop(1, 'rgba(0,0,10,0.05)');
  ctx.fillStyle = shade;
  ctx.fillRect(sx - body.radius, sy - body.radius, body.radius * 2, body.radius * 2);
  ctx.restore();

  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(sx, sy, body.radius, 0, Math.PI * 2);
  ctx.stroke();
}

function drawDerelict(ctx, body, sx, sy, time) {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(Math.sin(time * 0.4) * 0.08);
  ctx.fillStyle = body.color;
  // Broken hull: a long spine with a snapped spar.
  ctx.fillRect(-26, -6, 52, 12);
  ctx.fillRect(-34, -3, 10, 6);
  ctx.fillStyle = body.land;
  ctx.fillRect(8, -14, 12, 8);
  ctx.fillRect(-14, 6, 10, 10);
  ctx.strokeStyle = 'rgba(255,180,80,0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.setLineDash([4, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
  // Blinking distress beacon.
  if (Math.sin(time * 4) > 0) {
    ctx.fillStyle = '#ff5a4a';
    ctx.beginPath();
    ctx.arc(20, -8, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawAnomaly(ctx, body, sx, sy, time) {
  ctx.save();
  ctx.translate(sx, sy);
  for (let i = 0; i < 3; i++) {
    const radius = body.radius * (0.55 + 0.35 * Math.sin(time * 1.3 + i * 2.1));
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    gradient.addColorStop(0, 'rgba(200,140,255,0.75)');
    gradient.addColorStop(0.6, 'rgba(124,63,212,0.35)');
    gradient.addColorStop(1, 'rgba(124,63,212,0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#e3c8ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, body.radius * 0.8, time, time + Math.PI * 1.4);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, body.radius * 0.5, -time * 1.4, -time * 1.4 + Math.PI);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, particles, camera) {
  ctx.save();
  for (const particle of particles) {
    const sx = particle.x - camera.x;
    const sy = particle.y - camera.y;
    if (sx < -20 || sx > camera.width + 20 || sy < -20 || sy > camera.height + 20) continue;
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(sx, sy, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function spawnThrustParticles(particles, ship) {
  const backX = ship.x - Math.cos(ship.angle) * 16;
  const backY = ship.y - Math.sin(ship.angle) * 16;
  particles.push({
    x: backX + (Math.random() - 0.5) * 6,
    y: backY + (Math.random() - 0.5) * 6,
    vx: -Math.cos(ship.angle) * 90 + (Math.random() - 0.5) * 30,
    vy: -Math.sin(ship.angle) * 90 + (Math.random() - 0.5) * 30,
    life: 0.45,
    maxLife: 0.45,
    size: 2 + Math.random() * 2.5,
    color: Math.random() < 0.5 ? '#ffb347' : '#ff7a3c',
  });
  if (particles.length > 240) particles.splice(0, particles.length - 240);
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

function drawScanPulse(ctx, scanner, camera) {
  if (!scanner.pulse) return;
  const sx = scanner.pulse.x - camera.x;
  const sy = scanner.pulse.y - camera.y;
  ctx.save();
  ctx.strokeStyle = `rgba(88,214,141,${Math.max(0, 1 - scanner.pulse.radius / scanner.pulse.maxRadius)})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(sx, sy, scanner.pulse.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawShip(ctx, ship, camera, time) {
  const sx = ship.x - camera.x;
  const sy = ship.y - camera.y;
  ctx.save();
  ctx.translate(sx, sy);
  // Engine flame while thrusting.
  if (ship.thrusting) {
    const flicker = 14 + Math.random() * 10;
    const flame = ctx.createLinearGradient(0, 0, -Math.cos(ship.angle) * 0, 0);
    void flame;
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.moveTo(-Math.cos(ship.angle) * 12 - Math.sin(ship.angle) * 5, -Math.sin(ship.angle) * 12 + Math.cos(ship.angle) * 5);
    ctx.lineTo(-Math.cos(ship.angle) * (12 + flicker), -Math.sin(ship.angle) * (12 + flicker));
    ctx.lineTo(-Math.cos(ship.angle) * 12 + Math.sin(ship.angle) * 5, -Math.sin(ship.angle) * 12 - Math.cos(ship.angle) * 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.rotate(ship.angle + Math.PI / 2);
  // The Kestrel: a dart silhouette with swept wings and a gold stripe.
  ctx.fillStyle = '#e8eef7';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(7, 10);
  ctx.lineTo(16, 14);
  ctx.lineTo(5, 8);
  ctx.lineTo(0, 12);
  ctx.lineTo(-5, 8);
  ctx.lineTo(-16, 14);
  ctx.lineTo(-7, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2b544';
  ctx.fillRect(-2, -8, 4, 12);
  ctx.fillStyle = '#7fd4ff';
  ctx.beginPath();
  ctx.arc(0, -6, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Velocity drift vector, so drift is visible even without thrust.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 40) {
    ctx.save();
    ctx.strokeStyle = 'rgba(127,212,255,0.55)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 6]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + (ship.vx / speed) * 46, sy + (ship.vy / speed) * 46);
    ctx.stroke();
    ctx.restore();
  }
  void time;
}

function drawNavLine(ctx, game) {
  const target = game.input.navTarget;
  if (!target) return;
  const sx = target.x - game.camera.x;
  const sy = target.y - game.camera.y;
  const shipSx = game.ship.x - game.camera.x;
  const shipSy = game.ship.y - game.camera.y;
  ctx.save();
  ctx.strokeStyle = 'rgba(242,181,68,0.7)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(shipSx, shipSy);
  ctx.lineTo(sx, sy);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#f2b544';
  ctx.beginPath();
  ctx.arc(sx, sy, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLabel(ctx, text, x, y, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = '12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
  ctx.restore();
}
