// Car physics (arcade grip model with handbrake drift) and rival AI that
// follows the centreline, brakes for curvature and rubber-bands to the player.
import { AI, CAR } from './config.js';
import { nearestIndex, onTrack, pointAt } from './track.js';

export function makeCar(style, name, isPlayer) {
  return {
    style, name, isPlayer,
    x: 0, y: 0, angle: 0, vx: 0, vy: 0,
    idx: 0, lap: 1, progress: 0, finished: false, finishTime: 0,
    drifting: false, onGrass: false, steerVis: 0,
  };
}

export function placeOnGrid(car, track, slot) {
  const back = Math.floor(slot / 2) * 34;
  const lat = slot % 2 === 0 ? -13 : 13;
  const p = pointAt(track, -8 - back, lat);
  car.x = p.x; car.y = p.y; car.angle = p.angle;
  car.vx = 0; car.vy = 0; car.lap = 1; car.progress = 0;
  car.idx = nearestIndex(track, car.x, car.y, 0);
}

function wrapAngle(a) {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

export function drivePlayer(car, keys, dt) {
  const fwdX = Math.cos(car.angle), fwdY = Math.sin(car.angle);
  let vf = car.vx * fwdX + car.vy * fwdY;
  let vl = -car.vx * fwdY + car.vy * fwdX;
  if (keys.up) vf += CAR.accel * dt;
  if (keys.down) vf -= (vf > 4 ? CAR.brake : CAR.accel * 0.55) * dt;
  const top = car.onGrass ? CAR.grassTop : CAR.topSpeed;
  vf = Math.max(-CAR.reverseMax, Math.min(top, vf));
  const steer = (keys.left ? -1 : 0) + (keys.right ? 1 : 0);
  car.steerVis = steer;
  const speedFactor = Math.min(1, Math.abs(vf) / 90);
  car.angle += steer * CAR.steerRate * speedFactor * dt * (vf < 0 ? -1 : 1) * (keys.drift ? 1.35 : 1);
  car.drifting = keys.drift && Math.abs(vf) > 60;
  const grip = car.drifting ? CAR.driftGrip : CAR.grip;
  vl -= vl * Math.min(1, grip * dt);
  const drag = car.onGrass ? CAR.grassDrag : CAR.drag;
  vf -= vf * drag * dt * 0.35;
  const nfx = Math.cos(car.angle), nfy = Math.sin(car.angle);
  car.vx = nfx * vf - nfy * vl;
  car.vy = nfy * vf + nfx * vl;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
}

export function driveAI(car, track, player, dt, seedPhase) {
  const look = pointAt(track, car.idx + AI.lookahead, Math.sin(seedPhase) * 10);
  const want = Math.atan2(look.y - car.y, look.x - car.x);
  const diff = wrapAngle(want - car.angle);
  car.steerVis = Math.max(-1, Math.min(1, diff * 2));
  car.angle += Math.max(-1, Math.min(1, diff * 3)) * CAR.steerRate * 0.82 * dt;
  let curveAhead = 0;
  for (let k = 8; k < 60; k += 8) curveAhead = Math.max(curveAhead, track[(car.idx + k) % track.length].curve);
  let target = AI.baseSpeed * (1 - Math.min(0.62, curveAhead * AI.brakeCurve));
  const gap = (player.progress - car.progress) / track.length;
  target *= 1 + Math.max(-AI.rubberBand, Math.min(AI.rubberBand, gap * 0.35));
  if (car.onGrass) target = Math.min(target, CAR.grassTop);
  const speed = Math.hypot(car.vx, car.vy);
  const accel = speed < target ? CAR.accel * 0.85 : -CAR.brake * 0.8;
  const ns = Math.max(0, speed + accel * dt);
  car.vx = Math.cos(car.angle) * ns;
  car.vy = Math.sin(car.angle) * ns;
  car.drifting = curveAhead > 0.55 && ns > 150;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
}

export function updateProgress(car, track, raceTime) {
  const prev = car.idx;
  car.idx = nearestIndex(track, car.x, car.y, car.idx);
  const m = track.length;
  let delta = car.idx - prev;
  if (delta > m / 2) delta -= m;
  if (delta < -m / 2) delta += m;
  car.progress += delta;
  const lapNow = Math.floor(car.progress / m) + 1;
  if (lapNow > car.lap) car.lap = lapNow;
  car.onGrass = !onTrack(track, car.x, car.y, car.idx);
  return car.lap;
}

export function carSpeed(car) {
  return Math.hypot(car.vx, car.vy);
}
