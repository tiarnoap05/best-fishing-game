// Keyboard and mouse, folded into one small vocabulary the game speaks:
// held (the reel / the charge), pressed (the strike, the jig), lean left
// and right, and the panel keys. Mouse position is kept for shop clicks.

export function makeInput(canvas) {
  const input = {
    held: false,
    pressed: false, // true for exactly one frame after a fresh press
    left: false,
    right: false,
    mouseX: 0,
    mouseY: 0,
    clicked: false, // one frame, with mouseX/mouseY at the click
    keys: new Set(), // one-frame key taps, lower-case
  };
  const down = new Set();

  const press = () => {
    if (!input.held) input.pressed = true;
    input.held = true;
  };
  const release = () => { input.held = false; };

  addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    down.add(k);
    input.keys.add(k);
    if (k === ' ' || k === 'enter') { press(); e.preventDefault(); }
    if (k === 'arrowleft' || k === 'a') input.left = true;
    if (k === 'arrowright' || k === 'd') input.right = true;
    if (['arrowup', 'arrowdown'].includes(k)) e.preventDefault();
  });
  addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    down.delete(k);
    if (k === ' ' || k === 'enter') release();
    if (k === 'arrowleft' || k === 'a') input.left = down.has('arrowleft') || down.has('a');
    if (k === 'arrowright' || k === 'd') input.right = down.has('arrowright') || down.has('d');
  });

  const toLocal = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  };
  canvas.addEventListener('mousedown', (e) => {
    const p = toLocal(e);
    input.mouseX = p.x; input.mouseY = p.y;
    input.clicked = true;
    press();
  });
  addEventListener('mouseup', release);
  canvas.addEventListener('mousemove', (e) => {
    const p = toLocal(e);
    input.mouseX = p.x; input.mouseY = p.y;
  });
  canvas.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    const p = toLocal(t);
    input.mouseX = p.x; input.mouseY = p.y;
    input.clicked = true;
    press();
    e.preventDefault();
  }, { passive: false });
  canvas.addEventListener('touchend', (e) => { release(); e.preventDefault(); }, { passive: false });

  // Called at the end of every frame: edges live for one frame only.
  input.endFrame = () => {
    input.pressed = false;
    input.clicked = false;
    input.keys.clear();
  };
  return input;
}
