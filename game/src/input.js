// Keyboard input: WASD/arrows to drive, Space handbrake, R restart.
export const keys = { up: false, down: false, left: false, right: false, drift: false };

const MAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'drift',
};

export function initInput(onRestart) {
  addEventListener('keydown', (e) => {
    const k = MAP[e.code];
    if (k) { keys[k] = true; e.preventDefault(); }
    if (e.code === 'KeyR' && onRestart) onRestart();
  });
  addEventListener('keyup', (e) => {
    const k = MAP[e.code];
    if (k) keys[k] = false;
  });
}
