// Track geometry: a closed Catmull-Rom loop sampled into a centreline with
// tangents, normals and curvature, plus nearest-point and progress helpers.
import { SAMPLES, TRACK_HALF } from './config.js';

// Control points (x, y) around the circuit: bottom start straight, right
// sweeper, tight hairpin top-right, back straight, S-curves on the left.
const CTRL = [
  [300, 540], [520, 548], [740, 540], [880, 470], [905, 360],
  [830, 285], [880, 205], [800, 140], [640, 150], [480, 128],
  [330, 150], [205, 205], [250, 300], [170, 380], [215, 480],
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

export function buildTrack() {
  const pts = [];
  const n = CTRL.length;
  const per = Math.floor(SAMPLES / n);
  for (let i = 0; i < n; i++) {
    const p0 = CTRL[(i + n - 1) % n], p1 = CTRL[i], p2 = CTRL[(i + 1) % n], p3 = CTRL[(i + 2) % n];
    for (let j = 0; j < per; j++) {
      const t = j / per;
      pts.push({ x: catmull(p0[0], p1[0], p2[0], p3[0], t), y: catmull(p0[1], p1[1], p2[1], p3[1], t) });
    }
  }
  const m = pts.length;
  for (let i = 0; i < m; i++) {
    const a = pts[(i + m - 1) % m], b = pts[(i + 1) % m];
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    pts[i].tx = dx / len; pts[i].ty = dy / len;
    pts[i].nx = -pts[i].ty; pts[i].ny = pts[i].tx;
  }
  for (let i = 0; i < m; i++) {
    const a = pts[(i + m - 6) % m], b = pts[(i + 6) % m];
    pts[i].curve = Math.abs(Math.atan2(b.ty, b.tx) - Math.atan2(a.ty, a.tx));
    if (pts[i].curve > Math.PI) pts[i].curve = 2 * Math.PI - pts[i].curve;
  }
  return pts;
}

export function nearestIndex(track, x, y, hint) {
  const m = track.length;
  let best = hint, bestD = Infinity;
  for (let k = -40; k <= 40; k++) {
    const i = ((hint + k) % m + m) % m;
    const dx = track[i].x - x, dy = track[i].y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

export function distToLine(track, x, y, i) {
  const p = track[i];
  return Math.abs((x - p.x) * p.nx + (y - p.y) * p.ny);
}

export function onTrack(track, x, y, i) {
  return distToLine(track, x, y, i) <= TRACK_HALF;
}

export function pointAt(track, i, lateral) {
  const p = track[((i % track.length) + track.length) % track.length];
  return { x: p.x + p.nx * lateral, y: p.y + p.ny * lateral, angle: Math.atan2(p.ty, p.tx) };
}
