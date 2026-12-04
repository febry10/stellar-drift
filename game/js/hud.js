// hud.js — the ship's interface: top bar (fuel, credits, cargo, survey %,
// mission clock), the discovery log, the star-chart minimap, contract list,
// and the title / pause / game-over / victory screens.
import { WORLD_WIDTH, WORLD_HEIGHT } from './world.js';

export function drawHud(ctx, game) {
  const { width, height } = game.camera;
  drawTopBar(ctx, game, width);
  drawLogPanel(ctx, game, width, height);
  drawMinimap(ctx, game, width);
  drawContracts(ctx, game, width, height);
  drawSurveyPrompt(ctx, game, width, height);
  if (game.phase === 'title') drawTitleScreen(ctx, game, width, height);
  if (game.phase === 'paused') drawPausedScreen(ctx, width, height);
  if (game.phase === 'over') drawGameOverScreen(ctx, game, width, height);
  if (game.phase === 'won') drawVictoryScreen(ctx, game, width, height);
}

function drawTopBar(ctx, game, width) {
  const ship = game.ship;
  ctx.save();
  ctx.fillStyle = 'rgba(5,10,20,0.72)';
  ctx.fillRect(0, 0, width, 54);

  // Title + sector name.
  ctx.fillStyle = '#f2b544';
  ctx.font = 'bold 17px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('STELLAR DRIFT', 16, 22);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '12px monospace';
  ctx.fillText('SSV Kestrel · Sector Vela Reach', 16, 40);

  // Fuel gauge.
  const fuelX = 300;
  const fuelFraction = Math.max(0, ship.fuel / ship.maxFuel);
  ctx.fillStyle = '#1c2a44';
  ctx.fillRect(fuelX, 14, 170, 16);
  ctx.fillStyle = fuelFraction > 0.25 ? '#58d68d' : '#ff5a4a';
  ctx.fillRect(fuelX, 14, 170 * fuelFraction, 16);
  ctx.strokeStyle = '#9fb4d8';
  ctx.strokeRect(fuelX, 14, 170, 16);
  ctx.fillStyle = '#e8eef7';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(`FUEL ${Math.ceil(ship.fuel)}`, fuelX + 4, 26);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '11px monospace';
  ctx.fillText('burn: thrust 2.6/s · scan 1', fuelX, 44);

  // Credits, cargo, survey %, clock.
  const statsX = 500;
  ctx.fillStyle = '#e8eef7';
  ctx.font = 'bold 13px monospace';
  ctx.fillText(`◈ ${game.credits} CR`, statsX, 22);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '12px monospace';
  ctx.fillText(`Alloys ${game.cargo.alloys} · Exotic ${game.cargo.exotic} · Fuel cells ${game.cargo.fuel}`, statsX, 40);

  const surveyed = game.sector.bodies.filter((b) => b.surveyed).length;
  const pct = Math.round((surveyed / game.sector.chartedTotal) * 100);
  ctx.fillStyle = '#e8eef7';
  ctx.font = 'bold 13px monospace';
  ctx.fillText(`SURVEY ${pct}%  ${surveyed}/${game.sector.chartedTotal}`, width - 260, 22);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '12px monospace';
  ctx.fillText(`T+ ${formatClock(game.elapsed)}   Speed ${Math.round(Math.hypot(ship.vx, ship.vy))} m/s`, width - 260, 40);
  ctx.restore();
}

function drawLogPanel(ctx, game, width, height) {
  const entries = game.sector.log.slice(-6);
  const panelWidth = 330;
  const panelHeight = 24 + entries.length * 18 + 8;
  const x = 14;
  const y = height - panelHeight - 14;
  ctx.save();
  ctx.fillStyle = 'rgba(5,10,20,0.72)';
  ctx.fillRect(x, y, panelWidth, panelHeight);
  ctx.strokeStyle = 'rgba(159,180,216,0.35)';
  ctx.strokeRect(x, y, panelWidth, panelHeight);
  ctx.fillStyle = '#f2b544';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('— DISCOVERY LOG —', x + 10, y + 18);
  ctx.font = '12px monospace';
  entries.forEach((entry, i) => {
    ctx.fillStyle = entry.tone === 'find' ? '#8ff0b3' : entry.tone === 'warn' ? '#ffb37a' : '#cdd8ea';
    ctx.fillText(truncate(entry.text, 52), x + 10, y + 38 + i * 18);
  });
  ctx.restore();
}

function drawMinimap(ctx, game, width) {
  const mapWidth = 210;
  const mapHeight = 145;
  const x = width - mapWidth - 14;
  const y = 66;
  ctx.save();
  ctx.fillStyle = 'rgba(5,10,20,0.72)';
  ctx.fillRect(x, y, mapWidth, mapHeight);
  ctx.strokeStyle = 'rgba(159,180,216,0.35)';
  ctx.strokeRect(x, y, mapWidth, mapHeight);
  ctx.fillStyle = '#f2b544';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('STAR CHART', x + 8, y + 15);

  const scaleX = (mapWidth - 16) / WORLD_WIDTH;
  const scaleY = (mapHeight - 26) / WORLD_HEIGHT;
  const toMap = (wx, wy) => [x + 8 + wx * scaleX, y + 20 + wy * scaleY];

  // Star.
  const [starX, starY] = toMap(game.sector.star.x, game.sector.star.y);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(starX, starY, 4, 0, Math.PI * 2);
  ctx.fill();

  // Station.
  const [stX, stY] = toMap(game.sector.station.x, game.sector.station.y);
  ctx.fillStyle = '#f2b544';
  ctx.fillRect(stX - 3, stY - 3, 6, 6);

  // Bodies: gold when surveyed, pale when merely discovered, dim when unseen.
  for (const body of game.sector.bodies) {
    const [bx, by] = toMap(body.x, body.y);
    ctx.fillStyle = body.surveyed ? '#58d68d' : body.discovered ? '#e8eef7' : 'rgba(159,180,216,0.35)';
    ctx.beginPath();
    ctx.arc(bx, by, body.surveyed ? 3.5 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // The ship, always visible on the chart.
  const [shipX, shipY] = toMap(game.ship.x, game.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(shipX, shipY, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(shipX, shipY, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawContracts(ctx, game, width, height) {
  const x = 14;
  const y = 66;
  const panelWidth = 330;
  const panelHeight = 24 + game.sector.contracts.length * 18 + 8;
  ctx.save();
  ctx.fillStyle = 'rgba(5,10,20,0.72)';
  ctx.fillRect(x, y, panelWidth, panelHeight);
  ctx.strokeStyle = 'rgba(159,180,216,0.35)';
  ctx.strokeRect(x, y, panelWidth, panelHeight);
  ctx.fillStyle = '#f2b544';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('— CONTRACTS —', x + 10, y + 18);
  ctx.font = '12px monospace';
  game.sector.contracts.forEach((contract, i) => {
    ctx.fillStyle = contract.done ? '#58d68d' : '#cdd8ea';
    const mark = contract.done ? '✓' : '○';
    ctx.fillText(`${mark} ${truncate(contract.text, 38)}  +${contract.reward} CR`, x + 10, y + 38 + i * 18);
  });
  ctx.restore();
  void width;
  void height;
}

function drawSurveyPrompt(ctx, game, width, height) {
  if (game.phase !== 'playing') return;
  const hint = game.hint;
  if (!hint) return;
  ctx.save();
  ctx.fillStyle = 'rgba(5,10,20,0.78)';
  ctx.font = 'bold 13px monospace';
  const textWidth = ctx.measureText(hint).width + 28;
  // Top centre, under the top bar: the log panel owns the bottom left.
  const hintY = 62;
  ctx.fillRect((width - textWidth) / 2, hintY, textWidth, 30);
  ctx.strokeStyle = '#58d68d';
  ctx.strokeRect((width - textWidth) / 2, hintY, textWidth, 30);
  ctx.fillStyle = '#bff5d2';
  ctx.textAlign = 'center';
  ctx.fillText(hint, width / 2, hintY + 20);
  ctx.restore();
}

function drawCenteredPanel(ctx, width, height, panelWidth, panelHeight, title, lines, accent) {
  const x = (width - panelWidth) / 2;
  const y = (height - panelHeight) / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(4,8,18,0.88)';
  ctx.fillRect(x, y, panelWidth, panelHeight);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, panelWidth, panelHeight);
  ctx.fillStyle = accent;
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(title, width / 2, y + 52);
  ctx.font = '14px monospace';
  ctx.fillStyle = '#e8eef7';
  lines.forEach((line, i) => {
    ctx.fillText(line, width / 2, y + 92 + i * 26);
  });
  ctx.restore();
}

function drawTitleScreen(ctx, game, width, height) {
  ctx.save();
  ctx.fillStyle = 'rgba(3,6,14,0.55)';
  ctx.fillRect(0, 0, width, height);
  drawCenteredPanel(ctx, width, height, 640, 340, 'STELLAR DRIFT', [
    'Survey ship SSV Kestrel · Sector Vela Reach',
    '',
    'Fly with W A S D / arrows — thrust burns fuel, drift is real.',
    'E scans for hidden sites · F surveys a site when close and slow.',
    'Click the chart to set a nav target · F docks at Waystation Halcyon.',
    'Chart every site — 100% survey wins the sector.',
    '',
    'Press ENTER or click to launch',
  ], '#f2b544');
  ctx.restore();
  void game;
}

function drawPausedScreen(ctx, width, height) {
  drawCenteredPanel(ctx, width, height, 420, 170, 'PAUSED', [
    'Press P to resume · R to restart',
    'M toggles sound',
  ], '#9fb4d8');
}

function drawGameOverScreen(ctx, game, width, height) {
  const surveyed = game.sector.bodies.filter((b) => b.surveyed).length;
  drawCenteredPanel(ctx, width, height, 560, 300, 'STRANDED', [
    'Fuel exhausted, adrift in the dark between stars.',
    `Surveyed ${surveyed} of ${game.sector.chartedTotal} sites · ${game.credits} credits banked.`,
    '',
    'The Kestrel is recovered by a passing tug —',
    'but the survey contract goes to another crew.',
    '',
    'Press R to fly again',
  ], '#ff5a4a');
}

function drawVictoryScreen(ctx, game, width, height) {
  drawCenteredPanel(ctx, width, height, 640, 340, 'SECTOR CHARTED ★', [
    `All ${game.sector.chartedTotal} sites surveyed in ${formatClock(game.elapsed)}.`,
    `Final tally: ${game.credits} credits · ${game.cargo.alloys} alloys · ${game.cargo.exotic} exotic matter.`,
    '',
    'Vela Reach is mapped, every derelict logged,',
    'every anomaly named. The Guild pays in full.',
    '',
    'Press R to survey a new sector',
  ], '#58d68d');
}

export function formatClock(seconds) {
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function truncate(text, maxLength) {
  return text.length > maxLength ? text.slice(0, maxLength - 1) + '…' : text;
}
