// Rendering: grass, kerbs, asphalt, chequered finish line, cars with distinct
// silhouettes, tyre marks, dust, HUD bar off the road, countdown and results.
import { CAR, H, HUD_H, TOTAL_LAPS, TRACK_HALF, W } from './config.js';
import { carSpeed } from './car.js';

const STYLES = {
  wedge: { body: '#12b5a5', dark: '#0a6e64', glass: '#bff3ec' },
  sedan: { body: '#e5484d', dark: '#8f2329', glass: '#ffd9d9' },
  buggy: { body: '#f5c542', dark: '#9a7414', glass: '#fff3c4' },
  gt: { body: '#8b5cf6', dark: '#4c2a99', glass: '#e4d9ff' },
};

function pathTrack(ctx, track) {
  ctx.beginPath();
  ctx.moveTo(track[0].x, track[0].y);
  for (let i = 1; i < track.length; i++) ctx.lineTo(track[i].x, track[i].y);
  ctx.closePath();
}

function drawFinishLine(ctx, track) {
  const p = track[0];
  const half = TRACK_HALF;
  const rows = 3, cols = 8, cell = (half * 2) / cols;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.atan2(p.ty, p.tx));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#111827';
      ctx.fillRect(-cell * 1.5 + r * cell, -half + c * cell, cell, cell);
    }
  }
  ctx.restore();
}

function drawCar(ctx, car) {
  const s = STYLES[car.style];
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(-13, -7 + 2, 28, 14);
  ctx.fillStyle = '#1f2937';
  const wheel = (x, y) => ctx.fillRect(x - 3, y - 2.5, 6, 5);
  wheel(8, -8); wheel(8, 8); wheel(-9, -8); wheel(-9, 8);
  ctx.fillStyle = s.body;
  ctx.beginPath();
  if (car.style === 'wedge') {
    ctx.moveTo(16, 0); ctx.lineTo(6, -7); ctx.lineTo(-10, -7); ctx.lineTo(-14, -4);
    ctx.lineTo(-14, 4); ctx.lineTo(-10, 7); ctx.lineTo(6, 7); ctx.closePath();
  } else if (car.style === 'sedan') {
    ctx.moveTo(13, -6); ctx.lineTo(13, 6); ctx.lineTo(-12, 6); ctx.lineTo(-12, -6); ctx.closePath();
  } else if (car.style === 'buggy') {
    ctx.moveTo(11, 0); ctx.quadraticCurveTo(10, -8, 0, -8);
    ctx.quadraticCurveTo(-12, -8, -12, 0); ctx.quadraticCurveTo(-12, 8, 0, 8);
    ctx.quadraticCurveTo(10, 8, 11, 0); ctx.closePath();
  } else {
    ctx.moveTo(17, -3); ctx.lineTo(10, -6); ctx.lineTo(-13, -5); ctx.lineTo(-16, 0);
    ctx.lineTo(-13, 5); ctx.lineTo(10, 6); ctx.lineTo(17, 3); ctx.closePath();
  }
  ctx.fill();
  ctx.fillStyle = s.glass;
  ctx.fillRect(-2, -4.5, 8, 9);
  ctx.fillStyle = s.dark;
  if (car.style === 'wedge' || car.style === 'gt') ctx.fillRect(-15, -8, 3, 16);
  ctx.fillRect(11, -5, 2.5, 10);
  if (car.isPlayer) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(4, -13); ctx.lineTo(9, -18); ctx.lineTo(-1, -18); ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function fmtTime(t) {
  const m = Math.floor(t / 60), s = t - m * 60;
  return m + ':' + s.toFixed(2).padStart(5, '0');
}

function ordinal(n) { return ['1st', '2nd', '3rd', '4th'][n - 1] || n + 'th'; }

export function drawScene(ctx, state) {
  const { track, cars, player, marks, dust, phase, countT, raceTime, results } = state;
  ctx.fillStyle = '#3f9e4d';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#379145';
  for (let i = 0; i < 26; i++) {
    const gx = (i * 173) % W, gy = HUD_H + ((i * 211) % (H - HUD_H));
    ctx.fillRect(gx, gy, 60, 26);
  }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  pathTrack(ctx, track);
  ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = TRACK_HALF * 2 + 12; ctx.stroke();
  pathTrack(ctx, track);
  ctx.strokeStyle = '#e5484d'; ctx.lineWidth = TRACK_HALF * 2 + 12;
  ctx.setLineDash([26, 26]); ctx.stroke(); ctx.setLineDash([]);
  pathTrack(ctx, track);
  ctx.strokeStyle = '#4b5563'; ctx.lineWidth = TRACK_HALF * 2; ctx.stroke();
  pathTrack(ctx, track);
  ctx.strokeStyle = 'rgba(248,250,252,0.55)'; ctx.lineWidth = 3;
  ctx.setLineDash([18, 22]); ctx.stroke(); ctx.setLineDash([]);
  drawFinishLine(ctx, track);
  ctx.strokeStyle = 'rgba(17,24,39,0.5)'; ctx.lineWidth = 4;
  for (const mk of marks) {
    ctx.beginPath();
    ctx.moveTo(mk.x - Math.cos(mk.a) * 6, mk.y - Math.sin(mk.a) * 6);
    ctx.lineTo(mk.x + Math.cos(mk.a) * 6, mk.y + Math.sin(mk.a) * 6);
    ctx.stroke();
  }
  for (const d of dust) {
    ctx.fillStyle = 'rgba(210,190,140,' + d.a + ')';
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
  }
  const sorted = [...cars].sort((a, b) => a.y - b.y);
  for (const car of sorted) drawCar(ctx, car);
  drawHud(ctx, state);
  if (phase === 'count') drawCountdown(ctx, countT);
  if (phase === 'done') drawResults(ctx, results, player);
}

function drawHud(ctx, state) {
  const { player, raceTime, position } = state;
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, W, HUD_H);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, HUD_H - 4, W, 4);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LAP ' + Math.min(player.lap, TOTAL_LAPS) + '/' + TOTAL_LAPS, 22, 42);
  ctx.fillStyle = '#f59e0b';
  ctx.fillText(ordinal(position), 215, 42);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(fmtTime(raceTime), 330, 40);
  const kmh = Math.round(carSpeed(player) * CAR.kmFactor);
  ctx.textAlign = 'right';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillStyle = '#12b5a5';
  ctx.fillText(String(kmh), W - 110, 45);
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('km/h', W - 22, 45);
  ctx.textAlign = 'left';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = '#e5e7eb';
  ctx.fillText('APEX DRIFT', 470, 40);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#9ca3af';
  ctx.fillText('WASD drive - SPACE drift - R restart', 470, 58);
}

function drawCountdown(ctx, countT) {
  const lit = countT > 2 ? 1 : countT > 1 ? 2 : countT > 0 ? 3 : 0;
  const go = countT <= 0;
  ctx.fillStyle = 'rgba(17,24,39,0.82)';
  const bx = W / 2 - 120, by = 92;
  ctx.fillRect(bx, by, 240, 86);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(bx + 55 + i * 65, by + 38, 20, 0, Math.PI * 2);
    ctx.fillStyle = go ? '#22c55e' : i < lit ? '#ef4444' : '#374151';
    ctx.fill();
  }
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(go ? 'GO!' : 'READY...', W / 2, by + 76);
  ctx.textAlign = 'left';
}

function drawResults(ctx, results, player) {
  ctx.fillStyle = 'rgba(17,24,39,0.88)';
  ctx.fillRect(W / 2 - 250, 120, 500, 300);
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 36px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FINISH', W / 2, 172);
  ctx.font = 'bold 20px system-ui, sans-serif';
  results.forEach((r, i) => {
    const y = 222 + i * 44;
    ctx.fillStyle = r.car === player ? '#12b5a5' : '#f8fafc';
    ctx.textAlign = 'left';
    ctx.fillText(ordinal(i + 1) + '  ' + r.car.name, W / 2 - 200, y);
    ctx.textAlign = 'right';
    ctx.fillText(fmtTime(r.time), W / 2 + 200, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9ca3af';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Press R to race again', W / 2, 398);
  ctx.textAlign = 'left';
}
