// input.js — keyboard and mouse for one or two local players: WASD + mouse aim
// for player one (tap to pass, hold to charge a rising shot), arrows and , . /
// for player two, plus pause, mute, switch, press and rematch keys.
export function makeInput(canvas) {
  const keys = {};
  const mouse = { x: 640, y: 400, down: false, downAt: 0, right: false };
  window.addEventListener('keydown', (e) => { window.__audioUnlocked = true; keys[e.key.toLowerCase()] = true; if ([' ', 'arrowup', 'arrowdown'].includes(e.key.toLowerCase())) e.preventDefault(); });
  window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * 1280;
    mouse.y = ((e.clientY - r.top) / r.height) * 800;
  });
  canvas.addEventListener('mousedown', (e) => {
    window.__audioUnlocked = true;
    if (e.button === 0) { mouse.down = true; mouse.downAt = performance.now(); }
    if (e.button === 2) mouse.right = true;
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.down = false;
    if (e.button === 2) mouse.right = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return { keys, mouse, pressed: {} };
}

export function wasPressed(input, key) {
  const now = !!input.keys[key];
  const was = !!input.pressed[key];
  input.pressed[key] = now;
  return now && !was;
}
