// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays
// the real rules forward from a fresh world for a fixed stretch, steered by
// a simple autopilot, so the frame is what a real run looks like and the
// same seed always gives the same frame.
//
// The autopilot jumps the fences, hay bales and pumpkins, double-jumps a
// flaming oven, and slides under the farmer's knives. The end scene runs a
// careless pilot instead, so it is caught — the end screen a hurried player
// sees — unless the good pilot is asked for.

import { TURKEY_X, TURKEY } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_ESCAPED } from './render.js';

const STEP = 1 / 60;
const START_SECONDS = 0;
const PLAY_METRES = 250;
const LIMIT_SECONDS = 150;

// Every hazard still ahead of the turkey's beak, with its own closing
// speed: pumpkins roll toward the bird, so they arrive sooner than the
// scroll alone says. Returns the soonest to arrive.
function soonestHazard(state) {
  const speed = state.speed;
  let best = null;
  let bestTime = Infinity;
  for (const h of state.hazards) {
    if (h.kind === 'mud') continue;
    const closing = speed + (h.kind === 'pumpkin' ? 120 : 0);
    const gap = h.x - (TURKEY_X + TURKEY.width);
    const time = gap / Math.max(1, closing);
    if (time < -0.05) continue;
    if (time < bestTime) {
      bestTime = time;
      best = h;
    }
  }
  return best === null ? null : { hazard: best, time: bestTime };
}

function nearestKnife(state) {
  let best = null;
  for (const k of state.knives) {
    if (k.x + k.width < TURKEY_X - 30) continue;
    if (best === null || k.x < best.x) best = k;
  }
  return best;
}

// One autopilot decision per frame: jump, double-jump, slide, or nothing.
// A knife on its way means slide — unless a fence or oven is arriving at
// the same moment, when the pilot jumps and double-jumps to stay above
// both.
function autopilot(world, memory) {
  const state = world.state;
  const t = state.turkey;
  const threat = soonestHazard(state);
  const knife = nearestKnife(state);

  let jump = false;
  let slide = false;

  const knifeTime = knife === null
    ? Infinity
    : (knife.x - (TURKEY_X + TURKEY.width)) / 620;

  if (threat && t.onGround) {
    const isOven = threat.hazard.kind === 'oven';
    const jumpLead = isOven ? 0.44 : 0.32;
    if (threat.time < jumpLead) {
      jump = true;
      // A flaming oven, or a knife arriving while airborne: stay up longer.
      if ((isOven && threat.hazard.flameOn) || (knifeTime < 0.55 && knifeTime > 0)) {
        memory.secondJumpAt = state.time + 0.26;
      }
    }
  }
  if (!jump && memory.secondJumpAt > 0 && state.time >= memory.secondJumpAt && !t.onGround && t.jumps < 2) {
    jump = true;
    memory.secondJumpAt = -1;
  }
  if (!jump && knife && t.onGround) {
    if (knifeTime < 0.5 && knifeTime > -0.1) slide = true;
  }
  return { jump, slide };
}

function runForward(world, seconds, pilot) {
  const memory = { secondJumpAt: -1 };
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const decision = pilot ? autopilot(world, memory) : { jump: false, slide: false };
    const result = world.step(STEP, decision.jump, decision.slide);
    if (result.over || result.escaped) return result;
  }
  return null;
}

function runUntil(world, metres, pilot) {
  const memory = { secondJumpAt: -1 };
  const steps = Math.floor(LIMIT_SECONDS / STEP);
  for (let i = 0; i < steps; i += 1) {
    const decision = pilot ? autopilot(world, memory) : { jump: false, slide: false };
    const result = world.step(STEP, decision.jump, decision.slide);
    if (result.over || result.escaped) return result;
    if (world.state.distance >= metres) return null;
  }
  return null;
}

function runUntilKitchen(world) {
  // Run with the good pilot until the kitchen shows its oven on screen:
  // an oven inside the right two-thirds of the view, turkey still alive.
  const memory = { secondJumpAt: -1 };
  const steps = Math.floor(LIMIT_SECONDS / STEP);
  for (let i = 0; i < steps; i += 1) {
    const decision = autopilot(world, memory);
    const result = world.step(STEP, decision.jump, decision.slide);
    if (result.over || result.escaped) return result;
    const state = world.state;
    if (state.distance >= 470) {
      const oven = state.hazards.find((h) => h.kind === 'oven' && h.x > 550 && h.x < 1150);
      if (oven) return null;
    }
    if (state.distance >= 640) return null;
  }
  return null;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Names: start, play, kitchen, end; anything else
 * is start.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    runUntil(world, PLAY_METRES, true);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'kitchen') {
    runUntilKitchen(world);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    // A careless pilot: it never jumps, so the farmer catches the turkey
    // before the woods — the CAUGHT end screen, with a real run behind it.
    runForward(world, LIMIT_SECONDS, false);
    const escaped = world.state.escaped;
    return { screen: escaped ? SCREEN_ESCAPED : SCREEN_OVER, best: world.state.score };
  }
  runForward(world, START_SECONDS, true);
  return { screen: SCREEN_TITLE, best: 0 };
}
