// Gobble Getaway — the run itself: the turkey, the farmer, the hazards,
// the pickups and the three stages. No drawing here, only rules.
//
// The turkey holds a fixed x; the world scrolls past it. Distance is metres,
// speed is pixels per second, and the farmer is a gap in pixels behind the
// turkey that closes on every hit and opens again on clean running.

import {
  VIEW, GROUND_Y, TURKEY_X, GOAL_DISTANCE, PIXELS_PER_METRE, TURKEY, SPEED,
  LIVES_START, LIVES_MAX, INVULNERABLE_SECONDS, SCORE, FARMER, STAGES,
  HAZARDS, KNIFE, PICKUPS,
} from './config.js';

export function stageFor(distance) {
  for (const stage of STAGES) {
    if (distance < stage.to) return stage;
  }
  return STAGES[STAGES.length - 1];
}

export function createWorld(random) {
  const world = {
    random,
    time: 0,
    distance: 0,
    score: 0,
    lives: LIVES_START,
    speed: SPEED.start,
    farmerGap: FARMER.startGap,
    invulnerable: 0,
    over: false,
    escaped: false,
    // The bird.
    turkey: {
      y: GROUND_Y - TURKEY.height,
      vy: 0,
      jumps: 0,
      sliding: false,
      slideTimer: 0,
      onGround: true,
      inMud: false,
    },
    hazards: [],
    pickups: [],
    knives: [],
    spawnTimer: 1.1,
    knifeTimer: 2.5,
    lastKnifeAt: -10,
    shake: 0,
  };

  function reset() {
    world.time = 0;
    world.distance = 0;
    world.score = 0;
    world.lives = LIVES_START;
    world.speed = SPEED.start;
    world.farmerGap = FARMER.startGap;
    world.invulnerable = 0;
    world.over = false;
    world.escaped = false;
    world.turkey.y = GROUND_Y - TURKEY.height;
    world.turkey.vy = 0;
    world.turkey.jumps = 0;
    world.turkey.sliding = false;
    world.turkey.slideTimer = 0;
    world.turkey.onGround = true;
    world.turkey.inMud = false;
    world.hazards = [];
    world.pickups = [];
    world.knives = [];
    world.spawnTimer = 1.1;
    world.knifeTimer = 2.5;
    world.lastKnifeAt = -10;
    world.shake = 0;
  }

  function spawnHazard(stage) {
    const kind = random.pick(stage.hazards);
    const shape = HAZARDS[kind];
    const hazard = {
      kind,
      x: VIEW.width + 90,
      width: shape.width,
      height: shape.height,
      y: GROUND_Y - shape.height,
      passed: false,
    };
    if (kind === 'oven') {
      hazard.flameTimer = random.range(0.2, 0.9);
      hazard.flameOn = false;
    }
    if (kind === 'mud') hazard.y = GROUND_Y - shape.height;
    world.hazards.push(hazard);
    return hazard;
  }

  function spawnPickup(kind, x, y) {
    world.pickups.push({ kind, x, y, width: PICKUPS[kind].width, height: PICKUPS[kind].height, taken: false, phase: random.range(0, Math.PI * 2) });
  }

  function maybeSpawnPickup(stage, hazardX) {
    const roll = random.next();
    if (roll < 0.1 && world.lives < LIVES_MAX) {
      spawnPickup('feather', hazardX + 130, GROUND_Y - 150);
    } else if (roll < 0.18) {
      spawnPickup('pie', hazardX + 130, GROUND_Y - 130);
    } else if (roll < 0.62) {
      // A little arc of corn over the jump the hazard asks for.
      spawnPickup('corn', hazardX - 60, GROUND_Y - 130);
      spawnPickup('corn', hazardX + 10, GROUND_Y - 170);
      spawnPickup('corn', hazardX + 80, GROUND_Y - 130);
    }
  }

  function turkeyBox() {
    const t = world.turkey;
    const height = t.sliding ? TURKEY.slideHeight : TURKEY.height;
    // The box follows the bird: t.y is its top while airborne, and sliding
    // shortens it from the top down, so the feet stay on the ground.
    return { x: TURKEY_X, y: t.y + (TURKEY.height - height), width: TURKEY.width, height };
  }

  function overlaps(a, b, shrink) {
    const s = shrink || 0;
    const aw = a.width * (1 - s);
    const ah = a.height * (1 - s);
    const ax = a.x + (a.width - aw) / 2;
    const ay = a.y + (a.height - ah) / 2;
    return ax < b.x + b.width && ax + aw > b.x && ay < b.y + b.height && ay + ah > b.y;
  }

  function step(dt, jumpPressed, slideHeld) {
    const result = { hit: false, pickup: null, escaped: false, over: false, knifeThrown: false, ovenLit: false };
    if (world.over || world.escaped) return result;
    world.time += dt;
    const t = world.turkey;
    const stage = stageFor(world.distance);

    // --- the turkey: jump, double jump, slide ---
    if (jumpPressed) {
      if (t.onGround) {
        t.vy = -TURKEY.jumpSpeed;
        t.onGround = false;
        t.jumps = 1;
        t.sliding = false;
        t.slideTimer = 0;
      } else if (t.jumps < 2) {
        t.vy = -TURKEY.doubleJumpSpeed;
        t.jumps = 2;
        t.sliding = false;
        t.slideTimer = 0;
      }
    }
    if (slideHeld && t.onGround) {
      if (!t.sliding) t.slideTimer = TURKEY.slideSeconds;
      t.sliding = true;
    }
    if (t.slideTimer > 0) {
      t.slideTimer -= dt;
      if (t.slideTimer <= 0) t.sliding = false;
    }
    if (!t.onGround) {
      t.vy += TURKEY.gravity * dt;
      t.y += t.vy * dt;
      if (t.y >= GROUND_Y - TURKEY.height) {
        t.y = GROUND_Y - TURKEY.height;
        t.vy = 0;
        t.onGround = true;
        t.jumps = 0;
      }
    }

    // --- speed, distance, score ---
    let speed = Math.min(SPEED.max, SPEED.start + world.distance * SPEED.perMetre);
    t.inMud = false;
    for (const h of world.hazards) {
      if (h.kind === 'mud' && t.onGround && TURKEY_X + TURKEY.width > h.x && TURKEY_X < h.x + h.width) {
        t.inMud = true;
      }
    }
    if (t.inMud) speed *= HAZARDS.mud.slows;
    world.speed = speed;
    const metres = (speed * dt) / PIXELS_PER_METRE;
    world.distance += metres;
    world.score += metres * SCORE.perMetre;

    // --- the farmer: closer on a hit, drifting back on clean running ---
    if (world.invulnerable <= 0) world.farmerGap = Math.min(FARMER.startGap, world.farmerGap + FARMER.driftBack * dt);
    if (world.invulnerable > 0) world.invulnerable -= dt;
    if (world.shake > 0) world.shake -= dt;

    // --- spawning ---
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      const hazard = spawnHazard(stage);
      maybeSpawnPickup(stage, hazard.x);
      world.spawnTimer = random.range(stage.gap[0], stage.gap[1]);
    }
    if (stage.knifeEvery !== null) {
      world.knifeTimer -= dt;
      if (world.knifeTimer <= 0) {
        world.knives.push({
          x: TURKEY_X - world.farmerGap + 30,
          y: GROUND_Y - KNIFE.flyHeight - KNIFE.height,
          width: KNIFE.width,
          height: KNIFE.height,
          spin: 0,
        });
        world.knifeTimer = stage.knifeEvery * random.range(0.85, 1.2);
        world.lastKnifeAt = world.time;
        result.knifeThrown = true;
      }
    }

    // --- move everything left; pumpkins roll toward the turkey ---
    const box = turkeyBox();
    for (const h of world.hazards) {
      h.x -= speed * dt;
      if (h.kind === 'pumpkin') h.x -= HAZARDS.pumpkin.rollSpeed * dt;
      if (h.kind === 'oven') {
        h.flameTimer -= dt;
        if (h.flameTimer <= 0) {
          h.flameOn = !h.flameOn;
          h.flameTimer = h.flameOn ? HAZARDS.oven.flameSeconds : HAZARDS.oven.restSeconds;
          if (h.flameOn) result.ovenLit = true;
        }
      }
    }
    for (const p of world.pickups) p.x -= speed * dt;
    for (const k of world.knives) {
      // A thrown knife flies right across the screen at its throw speed:
      // the world scrolls left under it, so its screen speed is the throw.
      k.x += KNIFE.speed * dt;
      k.spin += dt * 14;
    }
    world.hazards = world.hazards.filter((h) => h.x + h.width > -40);
    world.pickups = world.pickups.filter((p) => p.x + p.width > -40 && !p.taken);
    world.knives = world.knives.filter((k) => k.x < VIEW.width + 80);

    // --- pickups ---
    for (const p of world.pickups) {
      if (!p.taken && overlaps(box, p, 0.1)) {
        p.taken = true;
        result.pickup = p.kind;
        if (p.kind === 'corn') world.score += SCORE.corn;
        if (p.kind === 'pie') world.score += SCORE.pie;
        if (p.kind === 'feather') {
          world.score += SCORE.feather;
          world.lives = Math.min(LIVES_MAX, world.lives + 1);
        }
      }
    }

    // --- hazards: a hit costs a life, unless the bird is untouchable ---
    if (world.invulnerable <= 0) {
      for (const h of world.hazards) {
        if (h.kind === 'mud') continue;
        let hb = { x: h.x, y: h.y, width: h.width, height: h.height };
        if (h.kind === 'oven' && h.flameOn) hb = { x: h.x, y: h.y - HAZARDS.oven.flameHeight, width: h.width, height: h.height + HAZARDS.oven.flameHeight };
        if (overlaps(box, hb, HAZARDS[h.kind].shrink)) {
          result.hit = true;
          break;
        }
      }
      if (!result.hit) {
        for (const k of world.knives) {
          if (overlaps(box, k, 0.12)) {
            result.hit = true;
            break;
          }
        }
      }
    }
    if (result.hit) {
      world.lives -= 1;
      world.invulnerable = INVULNERABLE_SECONDS;
      world.farmerGap = Math.max(FARMER.catchGap, world.farmerGap - FARMER.lunge);
      world.shake = 0.35;
      if (world.lives <= 0) {
        world.lives = 0;
        world.over = true;
        result.over = true;
      }
    }

    // --- escape: the woods ---
    if (world.distance >= GOAL_DISTANCE) {
      world.escaped = true;
      world.score += SCORE.escapeBonus;
      result.escaped = true;
    }
    return result;
  }

  return { state: world, stageFor, reset, step, turkeyBox };
}
