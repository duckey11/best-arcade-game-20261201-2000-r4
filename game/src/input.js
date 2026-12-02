// Input: arrows / WASD to fly, mouse to aim, Space or click to dash,
// R to restart, M to mute. One small state object the loop reads.
export function createInput(canvas) {
  const input = {
    up: false, down: false, left: false, right: false,
    mouseX: 640, mouseY: 400, mouseDown: false,
    mouseSeen: false, // true once the mouse has actually moved
    dashQueued: false, // consumed by the loop, one dash per press
    restartQueued: false,
    muteQueued: false,
    anyKey: false,
  };

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    input.anyKey = true;
    const dir = KEYMAP[e.code];
    if (dir) input[dir] = true;
    if (e.code === 'Space' && !e.repeat) input.dashQueued = true;
    if (e.code === 'KeyR' && !e.repeat) input.restartQueued = true;
    if (e.code === 'KeyM' && !e.repeat) input.muteQueued = true;
  });
  window.addEventListener('keyup', (e) => {
    const dir = KEYMAP[e.code];
    if (dir) input[dir] = false;
  });
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - r.left) / r.width) * canvas.width;
    input.mouseY = ((e.clientY - r.top) / r.height) * canvas.height;
    input.mouseSeen = true;
  });
  canvas.addEventListener('mousedown', (e) => {
    input.mouseDown = true;
    if (e.button === 0) input.dashQueued = true;
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });

  return input;
}
