// Gobble Getaway — the loop: title, run, pause, caught, escaped.
// Reads ?shot=<name>&seed=<n> for the screenshot poses: the world is staged
// once and then held still while the render clock keeps the scene alive.

import { VIEW, GROUND_Y } from './config.js';
import { makeRandom } from './random.js';
import { createWorld } from './world.js';
import {
  drawScene, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_ESCAPED,
  SCREEN_PAUSED, RESTART_BUTTON,
} from './render.js';
import { createInput, inside } from './input.js';
import { ensureAudio, startMusic, stopMusic, sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') || '', 10);
const random = makeRandom(Number.isFinite(seedParam) ? seedParam : (Date.now() % 2147483647));
const world = createWorld(random);
const input = createInput(canvas);

const statusEl = document.getElementById('status');
function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

let screen = SCREEN_TITLE;
let best = 0;
let time = 1.0;
let lastFrame = performance.now();
let shotMode = null;
let shotFrozen = false;

const shotName = params.get('shot');
if (shotName) {
  shotMode = stageShot(shotName, world);
  screen = shotMode.screen;
  best = shotMode.best;
  shotFrozen = true;
}

function startRun() {
  ensureAudio();
  startMusic();
  world.reset();
  screen = SCREEN_PLAY;
  announce('Running! Jump the fences, slide under the knives, reach the woods.');
}

function endRun(escaped) {
  stopMusic();
  screen = escaped ? SCREEN_ESCAPED : SCREEN_OVER;
  best = Math.max(best, world.state.score);
  if (escaped) sfx.gobble();
  else sfx.caught();
  announce(escaped
    ? `Escaped! Score ${Math.floor(world.state.score)}.`
    : `Caught after ${Math.floor(world.state.distance)} metres. Score ${Math.floor(world.state.score)}.`);
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  const pressed = input.state;

  if (shotMode) {
    // Staged once: hold the world and the render clock, so the frame is the
    // same every time it is taken — and the turkey never blinks out of it.
    drawScene(ctx, world.state, screen, time, best, false);
    if (!window.__shotReady) window.__shotReady = true;
    requestAnimationFrame(frame);
    return;
  }
  time += dt;

  if (screen === SCREEN_TITLE) {
    if (pressed.pressed) {
      sfx.click();
      startRun();
    }
  } else if (screen === SCREEN_PLAY) {
    if (pressed.pauseQueued) {
      screen = SCREEN_PAUSED;
      stopMusic();
      announce('Paused.');
    } else {
      const result = world.step(dt, pressed.jumpQueued, pressed.slideHeld);
      if (pressed.jumpQueued && world.state.turkey.jumps === 1) sfx.jump();
      else if (pressed.jumpQueued && world.state.turkey.jumps === 2) sfx.doubleJump();
      if (result.knifeThrown) sfx.knife();
      if (result.ovenLit) sfx.oven();
      if (result.pickup === 'corn') sfx.corn();
      else if (result.pickup === 'pie') sfx.pie();
      else if (result.pickup === 'feather') sfx.feather();
      if (result.hit) {
        sfx.hit();
        announce(`Ouch! ${world.state.lives} feathers left.`);
      }
      if (result.escaped) endRun(true);
      else if (result.over) endRun(false);
    }
  } else if (screen === SCREEN_PAUSED) {
    if (pressed.pauseQueued || pressed.pressed) {
      screen = SCREEN_PLAY;
      ensureAudio();
      startMusic();
    }
  } else if (screen === SCREEN_OVER || screen === SCREEN_ESCAPED) {
    const clickedButton = pressed.clicked && inside(pressed.pointerX, pressed.pointerY, RESTART_BUTTON);
    if (pressed.restartQueued || clickedButton) {
      sfx.click();
      startRun();
    }
  }

  drawScene(ctx, world.state, screen, time, best);
  input.consumeEdges();
  requestAnimationFrame(frame);
}

// Fit the 1280x720 canvas into the window without stretching it.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

canvas.width = VIEW.width;
canvas.height = VIEW.height;
canvas.setAttribute('aria-label', 'Gobble Getaway: a turkey escapes Thanksgiving dinner — jump the fences, slide under the knives, reach the pine woods');
requestAnimationFrame(frame);
