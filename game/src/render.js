// Drawing only: the world's state and the current screen in, pixels out. Everything is flat
// canvas shapes in an autumn palette — the turkey and the farmer, the farmyard, orchard and
// kitchen yard scrolling past, the obstacles (hay bale, fence, carving knife, oven, branch,
// mud), the corn, the HUD and the title, pause and end panels.

import { FIELD, FONT, OBSTACLES, PALETTE, RUN, STAGES, TURKEY } from "./config.js";
import { distanceMeters, score } from "./world.js";

export const SCREEN_TITLE = "title";
export const SCREEN_PLAY = "play";
export const SCREEN_PAUSED = "paused";
export const SCREEN_OVER = "over";

const SKY_BY_STAGE = [PALETTE.skyTop, PALETTE.orchardSkyTop, PALETTE.kitchenSkyTop];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, state) {
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
  gradient.addColorStop(0, SKY_BY_STAGE[state.stageIndex]);
  gradient.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
  ctx.fillStyle = "#fff3b0";
  ctx.beginPath();
  ctx.arc(1120, 108, 46, 0, Math.PI * 2);
  ctx.fill();
}

function drawHills(ctx, state) {
  const offset = -(state.distancePx * 0.25) % 640;
  ctx.fillStyle = PALETTE.hillFar;
  for (let base = offset - 640; base < FIELD.width + 640; base += 640) {
    ctx.beginPath();
    ctx.moveTo(base, FIELD.groundY);
    ctx.quadraticCurveTo(base + 320, FIELD.groundY - 190, base + 640, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
  }
  // A red barn sits in the farmyard stage; the farmhouse kitchen looms in the last stage.
  if (state.stageIndex === 0) {
    ctx.fillStyle = "#a33327";
    ctx.fillRect(120, FIELD.groundY - 190, 170, 130);
    ctx.fillStyle = "#7e271d";
    ctx.beginPath();
    ctx.moveTo(105, FIELD.groundY - 190);
    ctx.lineTo(205, FIELD.groundY - 255);
    ctx.lineTo(305, FIELD.groundY - 190);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(185, FIELD.groundY - 140, 40, 80);
  } else if (state.stageIndex === 2) {
    ctx.fillStyle = "#5d4037";
    ctx.fillRect(880, FIELD.groundY - 215, 230, 155);
    ctx.fillStyle = "#3e2723";
    ctx.beginPath();
    ctx.moveTo(862, FIELD.groundY - 215);
    ctx.lineTo(995, FIELD.groundY - 285);
    ctx.lineTo(1128, FIELD.groundY - 215);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffb43a";
    ctx.fillRect(930, FIELD.groundY - 180, 34, 40);
    ctx.fillRect(1020, FIELD.groundY - 180, 34, 40);
    ctx.fillStyle = "#8d6e63";
    ctx.fillRect(1052, FIELD.groundY - 300, 22, 46);
  }
}

function drawGround(ctx, state) {
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
  ctx.fillStyle = PALETTE.groundDark;
  const offset = -(state.distancePx % 90);
  for (let x = offset - 90; x < FIELD.width + 90; x += 90) {
    ctx.fillRect(x, FIELD.groundY + 34, 44, 6);
    ctx.fillRect(x + 30, FIELD.groundY + 58, 44, 6);
  }
  // Orchard trees scroll past in stage 2.
  if (state.stageIndex === 1) {
    const treeOffset = -(state.distancePx * 0.6) % 420;
    for (let x = treeOffset - 420; x < FIELD.width + 420; x += 420) {
      ctx.fillStyle = "#6e4525";
      ctx.fillRect(x + 26, FIELD.groundY - 120, 16, 120);
      ctx.fillStyle = "#b5652a";
      ctx.beginPath();
      ctx.arc(x + 34, FIELD.groundY - 150, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.featherRed;
      for (const [dx, dy] of [[-26, -160], [18, -178], [40, -132], [-4, -120]]) {
        ctx.beginPath();
        ctx.arc(x + 34 + dx, FIELD.groundY + dy, 8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawBale(ctx, x) {
  const y = FIELD.groundY;
  ctx.fillStyle = "#d9a441";
  ctx.fillRect(x + 8, y - 52, 58, 52);
  ctx.beginPath();
  ctx.ellipse(x + 37, y - 26, 30, 27, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#b07f26";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(x + 37, y - 26, 19, 16, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x + 37, y - 26, 8, 7, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawFence(ctx, x, width) {
  const y = FIELD.groundY;
  ctx.fillStyle = "#9a6a3d";
  ctx.fillRect(x + 6, y - 76, 12, 76);
  ctx.fillRect(x + width - 18, y - 76, 12, 76);
  ctx.fillStyle = "#a97746";
  ctx.fillRect(x, y - 66, width, 13);
  ctx.fillRect(x, y - 36, width, 13);
}

function drawKnife(ctx, x) {
  const y = FIELD.groundY;
  // The chopping block.
  ctx.fillStyle = "#7a4a22";
  roundRect(ctx, x + 4, y - 34, 56, 34, 5);
  ctx.fill();
  ctx.strokeStyle = "#5d3717";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x + 32, y - 34, 28, 7, 0, 0, Math.PI);
  ctx.stroke();
  // The carving knife, blade up, stuck in the block.
  ctx.fillStyle = "#d7dde3";
  ctx.beginPath();
  ctx.moveTo(x + 26, y - 34);
  ctx.lineTo(x + 30, y - 78);
  ctx.quadraticCurveTo(x + 44, y - 84, x + 47, y - 66);
  ctx.lineTo(x + 40, y - 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#3a2a1a";
  roundRect(ctx, x + 38, y - 44, 22, 10, 4);
  ctx.fill();
}

function drawOven(ctx, x, width) {
  const y = FIELD.groundY;
  ctx.fillStyle = "#37404a";
  roundRect(ctx, x, y - 100, width, 100, 8);
  ctx.fill();
  ctx.fillStyle = "#232a31";
  roundRect(ctx, x + 14, y - 78, width - 28, 52, 6);
  ctx.fill();
  ctx.fillStyle = "#ff7b2e";
  roundRect(ctx, x + 20, y - 72, width - 40, 40, 4);
  ctx.fill();
  ctx.fillStyle = "#ffd23e";
  ctx.fillRect(x + 30, y - 46, width - 60, 8);
  ctx.fillStyle = "#59636e";
  ctx.fillRect(x + width - 26, y - 122, 12, 24);
  ctx.fillStyle = "#d7dde3";
  for (const dx of [16, 42, 68]) {
    ctx.beginPath();
    ctx.arc(x + dx, y - 90, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBranch(ctx, x, width) {
  const y = FIELD.groundY - 96;
  ctx.strokeStyle = "#6e4525";
  ctx.lineWidth = 17;
  ctx.beginPath();
  ctx.moveTo(x - 14, y - 26);
  ctx.quadraticCurveTo(x + width / 2, y + 12, x + width + 14, y - 20);
  ctx.stroke();
  ctx.fillStyle = "#b5652a";
  for (const dx of [8, 44, 82, 116]) {
    ctx.beginPath();
    ctx.arc(x + dx, y - 22 - (dx % 3) * 6, 17, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.featherRed;
  ctx.beginPath();
  ctx.arc(x + 62, y + 2, 8, 0, Math.PI * 2);
  ctx.fill();
}

function drawMud(ctx, x, width) {
  ctx.fillStyle = "#5d3a1a";
  ctx.beginPath();
  ctx.ellipse(x + width / 2, FIELD.groundY + 8, width / 2, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#7a4e24";
  ctx.beginPath();
  ctx.ellipse(x + width / 2 - 14, FIELD.groundY + 6, width / 4, 6, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawObstacle(ctx, obstacle) {
  if (obstacle.kind === "bale") drawBale(ctx, obstacle.x);
  else if (obstacle.kind === "fence") drawFence(ctx, obstacle.x, obstacle.width);
  else if (obstacle.kind === "knife") drawKnife(ctx, obstacle.x);
  else if (obstacle.kind === "oven") drawOven(ctx, obstacle.x, obstacle.width);
  else if (obstacle.kind === "branch") drawBranch(ctx, obstacle.x, obstacle.width);
  else if (obstacle.kind === "mud") drawMud(ctx, obstacle.x, obstacle.width);
}

function drawCorn(ctx, corn, time) {
  const y = FIELD.groundY - corn.lift - 16 + Math.sin(time * 3 + corn.x * 0.05) * 3;
  ctx.fillStyle = PALETTE.cornHusk;
  ctx.beginPath();
  ctx.moveTo(corn.x - 4, y + 12);
  ctx.quadraticCurveTo(corn.x - 16, y + 26, corn.x - 2, y + 28);
  ctx.quadraticCurveTo(corn.x + 4, y + 18, corn.x + 2, y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(corn.x + 10, y + 12);
  ctx.quadraticCurveTo(corn.x + 22, y + 26, corn.x + 8, y + 28);
  ctx.quadraticCurveTo(corn.x + 2, y + 18, corn.x + 4, y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.corn;
  roundRect(ctx, corn.x - 7, y - 18, 20, 34, 9);
  ctx.fill();
  ctx.fillStyle = "#dfa51f";
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      ctx.fillRect(corn.x - 4 + col * 6, y - 13 + row * 8, 3, 3);
    }
  }
}

function drawTurkey(ctx, state) {
  const turkey = state.turkey;
  const cx = turkey.x;
  const ground = FIELD.groundY - turkey.lift;
  const ducking = turkey.ducking && turkey.lift === 0;
  const blink = turkey.invulnerable > 0 && Math.floor(state.time * 14) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.35;
  const bodyY = ground - (ducking ? 34 : 46);
  const stretch = ducking ? 1.25 : 1;
  // Tail fan: five feathers fanned behind the body.
  const fan = [PALETTE.featherRed, PALETTE.featherOrange, PALETTE.featherGold, PALETTE.featherOrange, PALETTE.featherRed];
  for (let i = 0; i < 5; i += 1) {
    const angle = (-118 + i * 17) * (Math.PI / 180);
    ctx.fillStyle = fan[i];
    ctx.beginPath();
    ctx.ellipse(cx - 34 + Math.cos(angle) * 16, bodyY - 8 + Math.sin(angle) * 20, 10, 24, angle + Math.PI / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Legs, running in place.
  ctx.strokeStyle = PALETTE.beak;
  ctx.lineWidth = 5;
  const stride = turkey.lift > 0 ? 6 : Math.sin(turkey.runPhase) * 13;
  for (const side of [1, -1]) {
    ctx.beginPath();
    ctx.moveTo(cx - 2, ground - 16);
    ctx.lineTo(cx - 2 + stride * side, ground - 2);
    ctx.lineTo(cx + 5 + stride * side, ground - 2);
    ctx.stroke();
  }
  // Body and wing.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(cx, bodyY, 40 * stretch, ducking ? 24 : 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyWing;
  ctx.beginPath();
  ctx.ellipse(cx - 4, bodyY + 2, 24 * stretch, 16, -0.15, 0, Math.PI * 2);
  ctx.fill();
  // Neck, head, beak and wattle.
  const headX = cx + (ducking ? 52 : 38);
  const headY = bodyY - (ducking ? 8 : 34);
  ctx.strokeStyle = "#7a6a9a";
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(cx + 24, bodyY - 8);
  ctx.quadraticCurveTo(cx + 36, bodyY - 20, headX, headY + 6);
  ctx.stroke();
  ctx.fillStyle = "#8d7fb8";
  ctx.beginPath();
  ctx.arc(headX, headY, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.beak;
  ctx.beginPath();
  ctx.moveTo(headX + 10, headY - 3);
  ctx.lineTo(headX + 28, headY + 2);
  ctx.lineTo(headX + 10, headY + 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.wattle;
  ctx.beginPath();
  ctx.ellipse(headX + 12, headY + 12, 5, 9, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(headX + 5, headY - 4, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFarmer(ctx, state) {
  const turkey = state.turkey;
  const fx = turkey.x - 58 - state.chase * 3.1;
  if (fx < -170) return;
  const ground = FIELD.groundY;
  const bob = Math.abs(Math.sin(state.time * 11)) * 5;
  const top = ground - 148 - bob;
  // Legs in overalls, mid-stride.
  ctx.strokeStyle = PALETTE.farmerPants;
  ctx.lineWidth = 13;
  const stride = Math.sin(state.time * 11) * 17;
  for (const side of [1, -1]) {
    ctx.beginPath();
    ctx.moveTo(fx, top + 92);
    ctx.lineTo(fx + stride * side, ground - 4);
    ctx.stroke();
  }
  ctx.fillStyle = "#2b1a10";
  ctx.fillRect(fx + stride - 10, ground - 8, 20, 8);
  ctx.fillRect(fx - stride - 10, ground - 8, 20, 8);
  // Torso: red plaid shirt and overall straps.
  ctx.fillStyle = PALETTE.farmerShirt;
  roundRect(ctx, fx - 24, top + 34, 48, 62, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerPants;
  ctx.fillRect(fx - 24, top + 74, 48, 24);
  ctx.fillRect(fx - 16, top + 40, 9, 36);
  ctx.fillRect(fx + 7, top + 40, 9, 36);
  // The reaching arm, carving knife in hand.
  ctx.strokeStyle = PALETTE.farmerSkin;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(fx + 20, top + 44);
  ctx.lineTo(fx + 52, top + 30 - bob);
  ctx.stroke();
  ctx.fillStyle = "#d7dde3";
  ctx.beginPath();
  ctx.moveTo(fx + 52, top + 26 - bob);
  ctx.lineTo(fx + 88, top + 18 - bob);
  ctx.lineTo(fx + 54, top + 38 - bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#3a2a1a";
  ctx.fillRect(fx + 44, top + 26 - bob, 12, 8);
  // Head, straw hat, and a determined frown.
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.beginPath();
  ctx.arc(fx, top + 18, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(fx, top + 6, 27, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(fx - 13, top - 12, 26, 15);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(fx + 3, top + 14);
  ctx.lineTo(fx + 12, top + 17);
  ctx.moveTo(fx + 4, top + 30);
  ctx.lineTo(fx + 13, top + 28);
  ctx.stroke();
}

function drawGate(ctx, state) {
  const gateX = state.turkey.x + (RUN.goalMeters * RUN.pixelsPerMeter - state.distancePx);
  if (gateX > FIELD.width + 80 || gateX < -80) return;
  ctx.fillStyle = "#5d8a3c";
  ctx.fillRect(gateX - 8, FIELD.groundY - 190, 14, 190);
  ctx.fillRect(gateX + 118, FIELD.groundY - 190, 14, 190);
  ctx.fillStyle = PALETTE.paper;
  roundRect(ctx, gateX - 22, FIELD.groundY - 226, 168, 38, 8);
  ctx.fill();
  ctx.fillStyle = "#3c5a24";
  ctx.font = "800 21px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("FREEDOM →", gateX + 62, FIELD.groundY - 200);
  ctx.textAlign = "left";
}

function drawHeart(ctx, x, y, filled) {
  ctx.fillStyle = filled ? PALETTE.danger : "rgba(43,26,16,0.35)";
  ctx.beginPath();
  ctx.moveTo(x, y + 16);
  ctx.bezierCurveTo(x - 16, y, x - 8, y - 13, x, y - 5);
  ctx.bezierCurveTo(x + 8, y - 13, x + 16, y, x, y + 16);
  ctx.fill();
}

function drawHud(ctx, state, best) {
  ctx.fillStyle = "rgba(43,26,16,0.78)";
  roundRect(ctx, 14, 12, FIELD.width - 28, 64, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.paper;
  ctx.font = FONT.hud;
  ctx.fillText(`SCORE ${score(state)}`, 30, 52);
  const meters = distanceMeters(state);
  ctx.fillText(`${meters} m / ${RUN.goalMeters} m`, 330, 52);
  ctx.font = FONT.small;
  ctx.fillStyle = "#ffd9a0";
  ctx.fillText(STAGES[state.stageIndex].name, 560, 38);
  ctx.fillStyle = PALETTE.paper;
  ctx.font = FONT.small;
  ctx.fillText(`BEST ${best}`, 560, 62);
  for (let i = 0; i < RUN.startHearts; i += 1) drawHeart(ctx, 756 + i * 34, 42, i < state.hearts);
  // The chase bar: how much room the turkey has left before the farmer's hands.
  ctx.fillStyle = PALETTE.paper;
  ctx.font = FONT.small;
  ctx.fillText("FARMER", 880, 38);
  ctx.fillStyle = "rgba(255,246,230,0.25)";
  roundRect(ctx, 880, 46, 300, 14, 7);
  ctx.fill();
  ctx.fillStyle = state.chase < 30 ? PALETTE.danger : "#3ecf7a";
  roundRect(ctx, 880, 46, Math.max(10, (state.chase / RUN.maxChase) * 300), 14, 7);
  ctx.fill();
  // Progress to the freedom gate.
  ctx.fillStyle = "rgba(43,26,16,0.55)";
  roundRect(ctx, 14, FIELD.height - 26, FIELD.width - 28, 10, 5);
  ctx.fill();
  ctx.fillStyle = PALETTE.corn;
  roundRect(ctx, 14, FIELD.height - 26, Math.max(10, (meters / RUN.goalMeters) * (FIELD.width - 28)), 10, 5);
  ctx.fill();
}

function panel(ctx, title, lines, accent) {
  ctx.fillStyle = "rgba(43,26,16,0.72)";
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.paper;
  roundRect(ctx, 290, 148, 700, 424, 22);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.font = FONT.title;
  ctx.textAlign = "center";
  ctx.fillText(title, FIELD.width / 2, 268);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = FONT.body;
  lines.forEach((line, index) => ctx.fillText(line, FIELD.width / 2, 330 + index * 36));
  ctx.textAlign = "left";
}

function drawTitle(ctx, state, best) {
  drawWorld(ctx, state);
  panel(ctx, "GOBBLE RUN", [
    "Thanksgiving is coming, and Farmer Hank has sharpened",
    "the carving knife. You are Gus, the turkey. Run!",
    "",
    "Reach the freedom gate 1,000 m away — through the farmyard,",
    "the orchard and the kitchen yard — without being caught.",
    "",
    "SPACE / ↑ jump (twice to flap) · ↓ duck · ← → surge or ease off",
    best > 0 ? `Best score so far: ${best}` : "",
    "Press ENTER or tap to run",
  ], PALETTE.featherRed);
}

function drawOver(ctx, state, best) {
  drawWorld(ctx, state);
  const meters = distanceMeters(state);
  if (state.over === "escaped") {
    panel(ctx, "ESCAPED!", [
      "Gus bursts through the freedom gate, feathers flying.",
      "No Thanksgiving table for this bird — just open fields.",
      "",
      `Distance: ${meters} m · Score: ${score(state)}`,
      `Best score: ${best}`,
      "",
      "Press ENTER or tap to run again",
    ], "#3c5a24");
  } else {
    panel(ctx, "CAUGHT!", [
      "Farmer Hank's hand closes on a tail feather…",
      meters >= RUN.goalMeters - 60 ? `So close — the gate was ${RUN.goalMeters - meters} m away.` : `The gate was still ${RUN.goalMeters - meters} m away.`,
      "",
      `Distance: ${meters} m · Score: ${score(state)}`,
      `Best score: ${best}`,
      "",
      "Press ENTER or tap to run again",
    ], PALETTE.danger);
  }
}

function drawWorld(ctx, state) {
  drawSky(ctx, state);
  drawHills(ctx, state);
  drawGround(ctx, state);
  drawGate(ctx, state);
  for (const obstacle of state.obstacles) drawObstacle(ctx, obstacle);
  for (const corn of state.corns) drawCorn(ctx, corn, state.time);
  drawFarmer(ctx, state);
  drawTurkey(ctx, state);
}

/** Paint one frame: the world always, the HUD in play, and a panel over the other screens. */
export function render(ctx, state, screen, best) {
  if (screen === SCREEN_TITLE) {
    drawTitle(ctx, state, best);
    return;
  }
  if (screen === SCREEN_OVER) {
    drawOver(ctx, state, best);
    drawHud(ctx, state, best);
    return;
  }
  drawWorld(ctx, state);
  drawHud(ctx, state, best);
  if (screen === SCREEN_PAUSED) {
    ctx.fillStyle = "rgba(43,26,16,0.6)";
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.paper;
    ctx.font = FONT.head;
    ctx.textAlign = "center";
    ctx.fillText("PAUSED — press P to keep running", FIELD.width / 2, FIELD.height / 2);
    ctx.textAlign = "left";
  }
}
