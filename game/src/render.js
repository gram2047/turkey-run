// Gobble Getaway — every pixel the player sees: the dusk sky, the farm
// scrolling past, the turkey, the farmer on its tail, the hazards, the
// pickups, the HUD and the title and end screens. All art is drawn with the
// canvas API; the game ships no image files.

import {
  VIEW, GROUND_Y, TURKEY_X, GOAL_DISTANCE, PIXELS_PER_METRE, TURKEY,
  LIVES_START, INVULNERABLE_SECONDS, STAGES, HAZARDS, KNIFE, PICKUPS, PALETTE,
} from './config.js';
import { stageFor } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';
export const SCREEN_PAUSED = 'paused';

// Buttons the end screens offer; main.js reads these rects for clicks.
export const RESTART_BUTTON = { x: 490, y: 520, w: 300, h: 64 };

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function hexToRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

function mixHex(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return `rgb(${Math.round(lerp(ca[0], cb[0], t))},${Math.round(lerp(ca[1], cb[1], t))},${Math.round(lerp(ca[2], cb[2], t))})`;
}

// The sky blends from one stage's colours to the next across the last 60 m.
function stageBlend(distance) {
  const stage = stageFor(distance);
  const index = STAGES.indexOf(stage);
  const next = STAGES[Math.min(index + 1, STAGES.length - 1)];
  const span = 60;
  const t = index === STAGES.length - 1 ? 0 : Math.max(0, Math.min(1, (distance - (stage.to - span)) / span));
  return {
    stage,
    skyTop: mixHex(stage.skyTop, next.skyTop, t),
    skyMid: mixHex(stage.skyMid, next.skyMid, t),
    skyLow: mixHex(stage.skyLow, next.skyLow, t),
    ground: mixHex(stage.ground, next.ground, t),
    grass: mixHex(stage.grass, next.grass, t),
  };
}

function drawSky(ctx, blend, distance) {
  const gradient = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  gradient.addColorStop(0, blend.skyTop);
  gradient.addColorStop(0.55, blend.skyMid);
  gradient.addColorStop(1, blend.skyLow);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y + 2);
  // A low harvest sun.
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(1050, 150, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 138, 0.25)';
  ctx.beginPath();
  ctx.arc(1050, 150, 70, 0, Math.PI * 2);
  ctx.fill();
  // Slow clouds, drifting with the run.
  ctx.fillStyle = 'rgba(255, 235, 200, 0.35)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 430 - distance * 6) % (VIEW.width + 320) + VIEW.width + 320) % (VIEW.width + 320) - 160;
    const cy = 70 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 90, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 55, cy + 8, 60, 15, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Far hills.
  ctx.fillStyle = 'rgba(46, 26, 78, 0.55)';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW.width; x += 40) {
    ctx.lineTo(x, GROUND_Y - 90 - Math.sin((x + distance * 3) * 0.004) * 42);
  }
  ctx.lineTo(VIEW.width, GROUND_Y);
  ctx.closePath();
  ctx.fill();
}

function drawBarn(ctx, distance) {
  // One red barn slides past slowly, far behind the fence line.
  const period = 2600;
  const bx = (((-distance * PIXELS_PER_METRE * 0.25) % period) + period) % period - 320;
  if (bx < -320 || bx > VIEW.width + 320) return;
  const by = GROUND_Y;
  ctx.fillStyle = '#7e2f24';
  ctx.fillRect(bx, by - 150, 220, 150);
  ctx.fillStyle = '#5d2018';
  ctx.beginPath();
  ctx.moveTo(bx - 12, by - 150);
  ctx.lineTo(bx + 110, by - 215);
  ctx.lineTo(bx + 232, by - 150);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#e8d9b0';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(bx + 95, by - 150);
  ctx.lineTo(bx + 95, by - 60);
  ctx.lineTo(bx + 125, by - 60);
  ctx.lineTo(bx + 125, by - 150);
  ctx.moveTo(bx + 95, by - 105);
  ctx.lineTo(bx + 125, by - 105);
  ctx.stroke();
  ctx.fillStyle = '#e8d9b0';
  ctx.fillRect(bx + 30, by - 120, 26, 26);
}

function drawGround(ctx, blend, distance, time) {
  ctx.fillStyle = blend.ground;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = blend.grass;
  ctx.fillRect(0, GROUND_Y, VIEW.width, 14);
  // Fence posts scrolling with the world.
  ctx.fillStyle = '#5a3d24';
  const spacing = 130;
  const offset = (distance * PIXELS_PER_METRE) % spacing;
  for (let x = -offset; x < VIEW.width; x += spacing) {
    ctx.fillRect(x, GROUND_Y - 46, 10, 46);
  }
  ctx.fillStyle = '#6d4a2f';
  ctx.fillRect(0, GROUND_Y - 40, VIEW.width, 6);
  ctx.fillRect(0, GROUND_Y - 24, VIEW.width, 6);
  // Grass tufts and the odd fallen leaf, placed by distance so they scroll.
  const px = distance * PIXELS_PER_METRE;
  for (let i = 0; i < 26; i += 1) {
    const gx = ((i * 173 - px) % (VIEW.width + 120) + VIEW.width + 120) % (VIEW.width + 120) - 60;
    const gy = GROUND_Y + 34 + ((i * 47) % 96);
    ctx.strokeStyle = i % 3 === 0 ? '#d9a03c' : blend.grass;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx - 4, gy - 9);
    ctx.moveTo(gx + 4, gy);
    ctx.lineTo(gx + 8, gy - 10);
    ctx.stroke();
  }
  // Running dust behind the turkey.
  if (time !== null) {
    ctx.fillStyle = 'rgba(214, 178, 130, 0.5)';
    for (let i = 0; i < 3; i += 1) {
      const age = (time * 2 + i * 0.33) % 1;
      ctx.beginPath();
      ctx.arc(TURKEY_X - 30 - age * 46, GROUND_Y - 4 - age * 14, 3 + age * 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// The turkey, drawn at (x, groundY): body, fanned tail, wing, head, wattle,
// and legs that run when it is on the ground. scale grows it for the title.
export function drawTurkey(ctx, x, groundY, time, opts = {}) {
  const scale = opts.scale || 1;
  const sliding = !!opts.sliding;
  const airborne = !!opts.airborne;
  const blink = !!opts.blink;
  if (blink) return;
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);
  const run = airborne ? 0 : Math.sin(time * 16) * 6;
  // Tail fan, swaying as it runs.
  const sway = Math.sin(time * 6) * 0.06;
  ctx.save();
  ctx.rotate(-0.5 + sway);
  const tailColors = [PALETTE.tailB, PALETTE.tailA, PALETTE.tailC, PALETTE.tailA, PALETTE.tailB];
  for (let i = 0; i < 5; i += 1) {
    const angle = -1.05 + i * 0.52;
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = tailColors[i];
    ctx.beginPath();
    ctx.ellipse(-30, -26, 6.5, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(60, 30, 10, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 220, 150, 0.5)';
    ctx.beginPath();
    ctx.ellipse(-30, -44, 3, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  // Legs.
  ctx.strokeStyle = '#e8a33d';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  if (sliding) {
    ctx.beginPath();
    ctx.moveTo(-6, -8);
    ctx.lineTo(14, 0);
    ctx.moveTo(8, -8);
    ctx.lineTo(26, 0);
    ctx.stroke();
  } else if (airborne) {
    ctx.beginPath();
    ctx.moveTo(-6, -8);
    ctx.lineTo(-14, 4);
    ctx.moveTo(8, -8);
    ctx.lineTo(2, 6);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-6, -8);
    ctx.lineTo(-10 + run, 0);
    ctx.moveTo(8, -8);
    ctx.lineTo(12 - run, 0);
    ctx.stroke();
  }
  // Body.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(0, sliding ? -16 : -28, 34, sliding ? 16 : 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyLight;
  ctx.beginPath();
  ctx.ellipse(6, sliding ? -12 : -20, 22, sliding ? 10 : 16, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = PALETTE.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(-2, sliding ? -16 : -26, 18, 10, -0.3 + (airborne ? -0.5 : 0), 0, Math.PI * 2);
  ctx.fill();
  // Head, beak, wattle, eye.
  const headY = sliding ? -30 : -56;
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.arc(27, headY, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.beak;
  ctx.beginPath();
  ctx.moveTo(38, headY - 2);
  ctx.lineTo(54, headY + 3);
  ctx.lineTo(38, headY + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.wattle;
  ctx.beginPath();
  ctx.ellipse(33, headY + 11, 4.5, 8, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1210';
  ctx.beginPath();
  ctx.arc(31, headY - 5, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The farmer, chasing from behind at (x, groundY): hat, beard, overalls,
// and an arm that swings as he runs.
export function drawFarmer(ctx, x, groundY, time, throwing) {
  ctx.save();
  ctx.translate(x, groundY);
  const run = Math.sin(time * 14) * 5;
  // Legs.
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -34);
  ctx.lineTo(-10 + run, 0);
  ctx.moveTo(4, -34);
  ctx.lineTo(10 - run, 0);
  ctx.stroke();
  // Body: shirt and overalls.
  ctx.fillStyle = PALETTE.farmerShirt;
  ctx.fillRect(-16, -72, 34, 40);
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(-14, -52, 30, 20);
  // Head and beard.
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.beginPath();
  ctx.arc(2, -82, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8e0cc';
  ctx.beginPath();
  ctx.ellipse(6, -72, 9, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Hat.
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.fillRect(-12, -96, 28, 6);
  ctx.fillRect(-8, -110, 20, 15);
  // Arm: raised high just after throwing a knife.
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(14, -64);
  if (throwing) {
    ctx.lineTo(34, -92);
  } else {
    ctx.lineTo(26 - run * 0.6, -48);
  }
  ctx.stroke();
  ctx.restore();
}

function drawFence(ctx, h) {
  ctx.fillStyle = '#5a3d24';
  ctx.fillRect(h.x, h.y, 8, h.height);
  ctx.fillRect(h.x + h.width - 8, h.y, 8, h.height);
  ctx.fillStyle = '#6d4a2f';
  ctx.fillRect(h.x - 4, h.y + 10, h.width + 8, 7);
  ctx.fillRect(h.x - 4, h.y + 32, h.width + 8, 7);
}

function drawHay(ctx, h, time) {
  ctx.fillStyle = '#d9a83c';
  ctx.beginPath();
  ctx.ellipse(h.x + h.width / 2, h.y + h.height / 2, h.width / 2, h.height / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a67c22';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.ellipse(h.x + h.width / 2, h.y + h.height / 2, h.width / 2 - 8, (h.height / 2 - 8) * (1 - Math.abs(i) * 0.3), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // A wisp of straw on top.
  ctx.strokeStyle = '#e8c96a';
  ctx.beginPath();
  ctx.moveTo(h.x + 18, h.y + 4);
  ctx.quadraticCurveTo(h.x + 26, h.y - 8 + Math.sin(time * 3) * 2, h.x + 36, h.y + 2);
  ctx.stroke();
}

function drawPumpkin(ctx, h, time) {
  const cx = h.x + h.width / 2;
  const cy = h.y + h.height / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(time * 2.2);
  ctx.fillStyle = '#e07b28';
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b85c14';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.ellipse(i * 9, 0, 8, 20, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#3f6b2a';
  ctx.fillRect(-3, -26, 6, 8);
  ctx.restore();
}

function drawOven(ctx, h, time) {
  ctx.fillStyle = '#3a3a40';
  ctx.fillRect(h.x, h.y, h.width, h.height);
  ctx.fillStyle = '#232327';
  ctx.fillRect(h.x + 10, h.y + 14, h.width - 20, h.height - 28);
  ctx.fillStyle = PALETTE.ovenGlow;
  ctx.fillRect(h.x + 16, h.y + 22, h.width - 32, h.height - 44);
  ctx.fillStyle = '#3a3a40';
  ctx.fillRect(h.x + h.width - 22, h.y - 26, 16, 26);
  ctx.fillStyle = '#6b6b72';
  for (let i = 0; i < 3; i += 1) ctx.fillRect(h.x + 12 + i * 26, h.y + 2, 16, 5);
  if (h.flameOn) {
    const flicker = Math.sin(time * 22) * 6;
    const gradient = ctx.createLinearGradient(0, h.y - HAZARDS.oven.flameHeight, 0, h.y);
    gradient.addColorStop(0, 'rgba(255, 220, 90, 0.95)');
    gradient.addColorStop(0.5, 'rgba(255, 122, 26, 0.9)');
    gradient.addColorStop(1, 'rgba(200, 40, 10, 0.85)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(h.x + 8, h.y);
    ctx.quadraticCurveTo(h.x + 20, h.y - HAZARDS.oven.flameHeight - flicker, h.x + h.width / 2, h.y - HAZARDS.oven.flameHeight - 12 - flicker);
    ctx.quadraticCurveTo(h.x + h.width - 20, h.y - HAZARDS.oven.flameHeight - flicker, h.x + h.width - 8, h.y);
    ctx.closePath();
    ctx.fill();
  } else if (h.flameTimer < 0.5) {
    // Warning puffs just before the flame catches.
    ctx.fillStyle = 'rgba(255, 122, 26, 0.7)';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(h.x + 20 + i * 28, h.y - 8 - Math.sin(time * 9 + i) * 4, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawMud(ctx, h) {
  ctx.fillStyle = '#4a2f16';
  ctx.beginPath();
  ctx.ellipse(h.x + h.width / 2, GROUND_Y - 2, h.width / 2, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(160, 110, 60, 0.6)';
  ctx.beginPath();
  ctx.ellipse(h.x + h.width / 2 - 14, GROUND_Y - 3, 22, 4, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawHazard(ctx, h, time) {
  if (h.kind === 'fence') drawFence(ctx, h);
  else if (h.kind === 'hay') drawHay(ctx, h, time);
  else if (h.kind === 'pumpkin') drawPumpkin(ctx, h, time);
  else if (h.kind === 'oven') drawOven(ctx, h, time);
  else if (h.kind === 'mud') drawMud(ctx, h);
}

function drawCorn(ctx, p, time) {
  const bob = Math.sin(time * 4 + p.phase) * PICKUPS.corn.bob;
  const x = p.x + p.width / 2;
  const y = p.y + p.height / 2 + bob;
  ctx.fillStyle = '#f2c230';
  ctx.beginPath();
  ctx.ellipse(x, y, 11, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d9a01c';
  ctx.lineWidth = 1.5;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + i * 6, y - 14);
    ctx.lineTo(x + i * 6, y + 14);
    ctx.stroke();
  }
  ctx.fillStyle = '#4e7a35';
  ctx.beginPath();
  ctx.moveTo(x - 10, y + 8);
  ctx.lineTo(x - 4, y + 20);
  ctx.lineTo(x - 2, y + 8);
  ctx.closePath();
  ctx.fill();
}

function drawPie(ctx, p, time) {
  const bob = Math.sin(time * 4 + p.phase) * PICKUPS.pie.bob;
  const x = p.x + p.width / 2;
  const y = p.y + p.height / 2 + bob;
  ctx.fillStyle = '#c98a3a';
  ctx.beginPath();
  ctx.moveTo(x - 18, y + 8);
  ctx.lineTo(x + 18, y + 8);
  ctx.lineTo(x + 10, y - 12);
  ctx.lineTo(x - 10, y - 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a5a1e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 12);
  ctx.lineTo(x + 10, y + 8);
  ctx.moveTo(x + 10, y - 12);
  ctx.lineTo(x - 10, y + 8);
  ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath();
  ctx.arc(x, y - 12, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawFeather(ctx, p, time) {
  const bob = Math.sin(time * 4 + p.phase) * PICKUPS.feather.bob;
  const x = p.x + p.width / 2;
  const y = p.y + p.height / 2 + bob;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(time * 2 + p.phase) * 0.25);
  ctx.fillStyle = 'rgba(255, 215, 90, 0.3)';
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b93c';
  ctx.beginPath();
  ctx.ellipse(0, -4, 9, 18, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6b1a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.lineTo(2, -22);
  ctx.stroke();
  ctx.restore();
}

function drawKnife(ctx, k) {
  ctx.save();
  ctx.translate(k.x + k.width / 2, k.y + k.height / 2);
  ctx.rotate(k.spin);
  ctx.fillStyle = '#8a8f96';
  ctx.fillRect(-26, -2, 22, 4);
  ctx.fillStyle = KNIFE_COLOR;
  ctx.beginPath();
  ctx.moveTo(-4, -6);
  ctx.lineTo(26, 0);
  ctx.lineTo(-4, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

const KNIFE_COLOR = '#d7dde3';

function drawFeatherIcon(ctx, x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = filled ? '#e8b93c' : 'rgba(232, 185, 60, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 7, 13, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = filled ? '#8a6b1a' : 'rgba(138, 107, 26, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.lineTo(2, -14);
  ctx.stroke();
  ctx.restore();
}

function drawHud(ctx, world, screen) {
  const distance = Math.min(world.distance, GOAL_DISTANCE);
  const remaining = Math.max(0, Math.ceil(GOAL_DISTANCE - distance));
  // Top bar.
  ctx.fillStyle = 'rgba(20, 12, 30, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, 64);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Score ${Math.floor(world.score)}`, 24, 33);
  // Progress to the woods.
  const barX = 430;
  const barW = 420;
  ctx.fillStyle = 'rgba(255, 243, 214, 0.25)';
  ctx.fillRect(barX, 24, barW, 16);
  ctx.fillStyle = '#7d9b3a';
  ctx.fillRect(barX, 24, barW * (distance / GOAL_DISTANCE), 16);
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 2;
  ctx.strokeRect(barX, 24, barW, 16);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${remaining}m to the woods`, barX + barW / 2, 33);
  ctx.fillStyle = '#7d9b3a';
  ctx.beginPath();
  ctx.moveTo(barX + barW + 14, 16);
  ctx.lineTo(barX + barW + 26, 26);
  ctx.lineTo(barX + barW + 14, 36);
  ctx.closePath();
  ctx.fill();
  // Lives as feathers.
  for (let i = 0; i < LIVES_START + 1; i += 1) {
    drawFeatherIcon(ctx, VIEW.width - 160 + i * 34, 32, i < world.lives);
  }
  // Stage name.
  ctx.fillStyle = 'rgba(255, 243, 214, 0.85)';
  ctx.font = 'italic 19px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(stageFor(world.distance).name, 24, 84);
  if (screen === SCREEN_PLAY && world.turkey.inMud) {
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Mud! Shake it off!', VIEW.width / 2, 96);
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(24, 14, 34, 0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#d9a03c';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
}

function drawTitle(ctx, world, time, best) {
  ctx.fillStyle = 'rgba(20, 10, 30, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawTurkey(ctx, 300, GROUND_Y, time, { scale: 2.2 });
  drawFarmer(ctx, 980, GROUND_Y, time, false);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('GOBBLE GETAWAY', VIEW.width / 2, 130);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'italic 30px Georgia, serif';
  ctx.fillText('A turkey\'s Thanksgiving escape', VIEW.width / 2, 180);
  ctx.font = '22px Georgia, serif';
  ctx.fillText('The farmer is coming. The oven is hot. Run 1200m to the pine woods.', VIEW.width / 2, 250);
  ctx.fillText('SPACE / CLICK — jump (twice for a double jump)      ↓ / S — slide under knives', VIEW.width / 2, 292);
  ctx.fillText('Grab corn and pie. Golden feathers mend a wing. Mind the mud.', VIEW.width / 2, 324);
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 30px Georgia, serif';
  const pulse = 0.75 + Math.sin(time * 4) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillText('CLICK OR PRESS SPACE TO RUN', VIEW.width / 2, 620);
  ctx.globalAlpha = 1;
  if (best > 0) {
    ctx.fillStyle = '#fff3d6';
    ctx.font = '20px Georgia, serif';
    ctx.fillText(`Best escape so far: ${Math.floor(best)} points`, VIEW.width / 2, 662);
  }
}

function drawEnd(ctx, world, time, best, escaped) {
  ctx.fillStyle = escaped ? 'rgba(20, 50, 20, 0.5)' : 'rgba(50, 10, 10, 0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 340, 130, 600, 360);
  ctx.textAlign = 'center';
  ctx.fillStyle = escaped ? '#b8e986' : '#ff9a8a';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', VIEW.width / 2, 220);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '26px Georgia, serif';
  ctx.fillText(
    escaped
      ? 'The turkey made the pine woods — no Thanksgiving dinner today.'
      : 'The farmer caught up at the edge of the farm. So close.',
    VIEW.width / 2,
    272,
  );
  ctx.font = '24px Georgia, serif';
  ctx.fillText(`Score ${Math.floor(world.score)}    Distance ${Math.floor(Math.min(world.distance, GOAL_DISTANCE))}m`, VIEW.width / 2, 330);
  ctx.fillText(`Corn and pie along the way — best ${Math.floor(best)}`, VIEW.width / 2, 366);
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('Press R or click the button to run again', VIEW.width / 2, 420);
  // Restart button.
  ctx.fillStyle = '#d9a03c';
  ctx.fillRect(RESTART_BUTTON.x, RESTART_BUTTON.y, RESTART_BUTTON.w, RESTART_BUTTON.h);
  ctx.fillStyle = '#2e1a10';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('RUN AGAIN', VIEW.width / 2, RESTART_BUTTON.y + 33);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20, 10, 30, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
  ctx.font = '24px Georgia, serif';
  ctx.fillText('Press P to keep running', VIEW.width / 2, VIEW.height / 2 + 40);
}

// The whole frame: world first, then the screen on top of it. allowBlink
// is false for a staged screenshot, where the bird must never blink out.
export function drawScene(ctx, world, screen, time, best, allowBlink = true) {
  ctx.save();
  if (world.shake > 0) {
    const mag = world.shake * 22;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  const blend = stageBlend(world.distance);
  drawSky(ctx, blend, world.distance);
  drawBarn(ctx, world.distance);
  drawGround(ctx, blend, world.distance, screen === SCREEN_PLAY ? time : null);
  for (const h of world.hazards) drawHazard(ctx, h, time);
  for (const p of world.pickups) {
    if (p.taken) continue;
    if (p.kind === 'corn') drawCorn(ctx, p, time);
    else if (p.kind === 'pie') drawPie(ctx, p, time);
    else drawFeather(ctx, p, time);
  }
  for (const k of world.knives) drawKnife(ctx, k);
  const t = world.turkey;
  const farmerX = TURKEY_X - world.farmerGap;
  // On the title screen the world is only a backdrop: the big turkey and
  // the farmer of the title art carry it, so no second bird runs below.
  if (screen !== SCREEN_TITLE) {
    if (farmerX > -80) drawFarmer(ctx, farmerX, GROUND_Y, time, world.time - (world.lastKnifeAt || 0) < 0.5);
    const blink = allowBlink && world.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
    drawTurkey(ctx, TURKEY_X, t.y + TURKEY.height, time, {
      sliding: t.sliding,
      airborne: !t.onGround,
      blink,
    });
  }
  ctx.restore();

  // A red flash on a fresh hit.
  if (world.invulnerable > INVULNERABLE_SECONDS - 0.18 && world.lives < LIVES_START) {
    ctx.fillStyle = 'rgba(200, 30, 20, 0.18)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  drawHud(ctx, world, screen);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world, time, best);
  else if (screen === SCREEN_OVER) drawEnd(ctx, world, time, best, false);
  else if (screen === SCREEN_ESCAPED) drawEnd(ctx, world, time, best, true);
  else if (screen === SCREEN_PAUSED) drawPaused(ctx);
}
