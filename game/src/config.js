// Apex Drift constants: canvas, track size, car tuning, race length.
export const W = 1024;
export const H = 640;
export const HUD_H = 64;
export const TOTAL_LAPS = 3;
export const TRACK_HALF = 34;
export const SAMPLES = 720;

export const CAR = {
  accel: 340,
  brake: 460,
  reverseMax: 90,
  topSpeed: 330,
  steerRate: 3.1,
  grip: 9.5,
  driftGrip: 2.2,
  drag: 0.55,
  grassDrag: 2.6,
  grassTop: 120,
  kmFactor: 0.62,
};

export const AI = {
  lookahead: 46,
  baseSpeed: 292,
  brakeCurve: 0.9,
  rubberBand: 0.16,
};
