// Keyboard, mouse and touch input, reduced to the few facts the game loop
// polls each frame: a jump pressed this frame, whether slide is held, and
// whether anything was pressed at all (menus advance on any key or click).

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const RESTART_KEYS = new Set(['KeyR', 'Enter']);

export function createInput(canvas) {
  const state = {
    jumpQueued: false,
    slideHeld: false,
    pressed: false,
    restartQueued: false,
    pauseQueued: false,
    pointerX: 0,
    pointerY: 0,
    clicked: false,
  };

  function queueJump() {
    state.jumpQueued = true;
    state.pressed = true;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (JUMP_KEYS.has(event.code)) {
      event.preventDefault();
      queueJump();
    } else if (SLIDE_KEYS.has(event.code)) {
      event.preventDefault();
      state.slideHeld = true;
      state.pressed = true;
    } else if (RESTART_KEYS.has(event.code)) {
      state.restartQueued = true;
      state.pressed = true;
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      state.pauseQueued = true;
    } else {
      state.pressed = true;
    }
  });
  window.addEventListener('keyup', (event) => {
    if (SLIDE_KEYS.has(event.code)) state.slideHeld = false;
  });
  window.addEventListener('blur', () => {
    state.slideHeld = false;
  });

  function pointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    state.pointerX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    state.pointerY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    state.clicked = true;
    state.pressed = true;
    queueJump();
  }
  canvas.addEventListener('pointerdown', pointerDown);
  canvas.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false });

  return {
    state,
    // Called once per frame after the game has read the edge-triggered flags.
    consumeEdges() {
      state.jumpQueued = false;
      state.restartQueued = false;
      state.pauseQueued = false;
      state.clicked = false;
      state.pressed = false;
    },
  };
}

// Is a point inside a rectangle? Used for the on-screen buttons.
export function inside(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
