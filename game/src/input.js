// Crimson Derby — keyboard and mouse input, kept apart from the simulation.
// The game reads this one object: which keys are held, where the pointer is
// (in logical pitch coordinates) and which clicks happened since last frame.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 640, y: 360, inside: false },
    /** Clicks queued since the last consume: {x, y, button}. */
    clicks: [],
    pressed: new Set(),
    attach() {
      window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
          e.preventDefault();
        }
        const key = e.key.toLowerCase();
        if (!e.repeat) this.pressed.add(key);
        this.keys.add(key);
      });
      window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
      window.addEventListener('blur', () => {
        this.keys.clear();
        this.pressed.clear();
      });
      canvas.addEventListener('pointermove', (e) => {
        const r = canvas.getBoundingClientRect();
        const sx = canvas.width / Math.max(1, r.width);
        const sy = canvas.height / Math.max(1, r.height);
        this.mouse.x = (e.clientX - r.left) * sx;
        this.mouse.y = (e.clientY - r.top) * sy;
        this.mouse.inside = true;
      });
      canvas.addEventListener('pointerdown', (e) => {
        const r = canvas.getBoundingClientRect();
        const sx = canvas.width / Math.max(1, r.width);
        const sy = canvas.height / Math.max(1, r.height);
        this.clicks.push({
          x: (e.clientX - r.left) * sx,
          y: (e.clientY - r.top) * sy,
          button: e.button,
        });
      });
      canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    },
    /** True only on the frame the key went down. */
    wasPressed(key) {
      return this.pressed.has(key.toLowerCase());
    },
    /** Move direction from WASD or arrows, normalized. */
    moveVector() {
      let x = 0;
      let y = 0;
      if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
      if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
      if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
      if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
      const len = Math.hypot(x, y);
      return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
    },
    sprinting() {
      return this.keys.has('shift');
    },
    endFrame() {
      this.pressed.clear();
      this.clicks.length = 0;
    },
  };
  return input;
}
