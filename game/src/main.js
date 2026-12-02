// Apex Drift entry point: race state machine (countdown, racing, finish),
// fixed-step loop, lap/position tracking, tyre marks and dust, plus the
// deterministic ?shot=1..4 showcase states used for screenshots.
import { H, TOTAL_LAPS, W } from './config.js';
import { buildTrack, pointAt } from './track.js';
import { carSpeed, driveAI, drivePlayer, makeCar, placeOnGrid, updateProgress } from './car.js';
import { initInput, keys } from './input.js';
import { drawScene } from './render.js';

const canvas = document.getElementById('game');
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext('2d');

const track = buildTrack();
const player = makeCar('wedge', 'YOU (TEAL WEDGE)', true);
const rivals = [
  makeCar('sedan', 'RUBY SEDAN', false),
  makeCar('buggy', 'SUNNY BUGGY', false),
  makeCar('gt', 'VIOLET GT', false),
];
const cars = [player, ...rivals];

const state = {
  track, cars, player,
  marks: [], dust: [],
  phase: 'count', countT: 3, raceTime: 0, position: 4, results: [],
};

function resetRace() {
  cars.forEach((car, i) => placeOnGrid(car, track, i));
  state.marks = []; state.dust = [];
  state.phase = 'count'; state.countT = 3; state.raceTime = 0;
  state.results = [];
}

function computePosition() {
  const order = [...cars].sort((a, b) => b.progress - a.progress);
  state.position = order.indexOf(player) + 1;
  return order;
}

function finishRace() {
  const order = computePosition();
  state.results = order.map((car, i) => ({
    car,
    time: car.finished ? car.finishTime : state.raceTime + (order.length - i) * 1.7,
  }));
  state.phase = 'done';
}

function step(dt) {
  if (state.phase === 'count') {
    state.countT -= dt;
    if (state.countT <= -0.6) state.phase = 'race';
    return;
  }
  if (state.phase !== 'race') return;
  state.raceTime += dt;
  drivePlayer(player, keys, dt);
  rivals.forEach((car, i) => driveAI(car, track, player, dt, i * 2.1 + state.raceTime * 0.05));
  for (const car of cars) {
    updateProgress(car, track, state.raceTime);
    if (!car.finished && car.lap > TOTAL_LAPS) {
      car.finished = true; car.finishTime = state.raceTime;
    }
    if ((car.drifting || (car.onGrass && carSpeed(car) > 70)) && state.marks.length < 900) {
      state.marks.push({ x: car.x, y: car.y, a: car.angle });
    }
    if (car.onGrass && carSpeed(car) > 40 && state.dust.length < 120) {
      state.dust.push({ x: car.x, y: car.y, r: 5 + Math.random() * 7, a: 0.5 });
    }
  }
  for (const d of state.dust) { d.r += dt * 14; d.a -= dt * 0.8; }
  state.dust = state.dust.filter((d) => d.a > 0.05);
  computePosition();
  if (player.finished) finishRace();
}

function placeAt(car, idx, lateral, speed, angleOff) {
  const p = pointAt(track, idx, lateral);
  car.x = p.x; car.y = p.y;
  car.angle = p.angle + (angleOff || 0);
  car.vx = Math.cos(p.angle) * speed;
  car.vy = Math.sin(p.angle) * speed;
  car.idx = ((idx % track.length) + track.length) % track.length;
}

function setupShot(n) {
  resetRace();
  if (n === 1) {
    state.phase = 'count'; state.countT = 1.6;
  } else if (n === 2) {
    state.phase = 'race'; state.raceTime = 47.32;
    const hairpin = Math.floor(track.length * 0.30);
    placeAt(player, hairpin, 6, 265, 0.55);
    player.lap = 2; player.progress = track.length + hairpin; player.drifting = true;
    for (let k = 0; k < 26; k++) {
      const p = pointAt(track, hairpin - k * 2, 6 + k * 0.4);
      state.marks.push({ x: p.x, y: p.y, a: p.angle + 0.5 });
    }
    placeAt(rivals[0], hairpin - 55, -10, 230, 0.2);
    placeAt(rivals[1], hairpin + 70, 8, 245, 0);
    placeAt(rivals[2], hairpin - 120, 12, 215, 0);
    rivals.forEach((c) => { c.lap = 2; c.progress = track.length + c.idx; });
    computePosition();
  } else if (n === 3) {
    state.phase = 'race'; state.raceTime = 96.08;
    const straight = Math.floor(track.length * 0.06);
    placeAt(rivals[0], straight + 26, -9, 300, 0);
    placeAt(player, straight, 9, 312, 0.06);
    placeAt(rivals[1], straight - 24, -6, 295, 0);
    placeAt(rivals[2], straight - 52, 10, 288, 0);
    cars.forEach((c) => { c.lap = 3; c.progress = track.length * 2 + c.idx; });
    rivals[0].progress += 26;
    computePosition();
  } else if (n === 4) {
    state.phase = 'race'; state.raceTime = 128.44;
    const fin = 10;
    placeAt(player, fin, 4, 180, 0);
    placeAt(rivals[0], fin + 60, -8, 170, 0);
    placeAt(rivals[1], fin - 40, 8, 165, 0);
    placeAt(rivals[2], fin - 90, -6, 160, 0);
    cars.forEach((c) => { c.lap = 3; c.progress = track.length * 2 + c.idx; });
    rivals[0].progress += 50;
    player.finished = true; player.finishTime = 128.44;
    rivals[0].finished = true; rivals[0].finishTime = 126.91;
    finishRace();
  }
}

const shotParam = new URLSearchParams(location.search).get('shot');
if (shotParam) setupShot(Number(shotParam));
else resetRace();

initInput(() => { if (!shotParam) resetRace(); });

let last = performance.now();
function frame(now) {
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotParam) step(dt);
  drawScene(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
