// World rendering: sunset sea, island land, scenery, kerbs, asphalt,
// boost pads, the checkered finish line and the start gantry.

import { seededRandom } from "./math-utils.js";
import {
  BOOST_PADS,
  ROAD_HALF,
  ROAD_WIDTH,
  TRACK_SAMPLES,
  WORLD,
  nearestOnTrack,
  pointAtFraction,
} from "./track-layout.js";

const LAND = [
  [180, 360], [420, 130], [820, 90], [1240, 60], [1620, 90], [1840, 260],
  [1780, 620], [1880, 980], [1680, 1280], [1180, 1360], [620, 1340],
  [260, 1240], [120, 900], [90, 560],
];

function pointInPolygon(x, y, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][0];
    const yi = polygon[i][1];
    const xj = polygon[j][0];
    const yj = polygon[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function buildScenery() {
  const random = seededRandom(771203);
  const scenery = [];
  let attempts = 0;
  while (scenery.length < 150 && attempts < 2400) {
    attempts++;
    const x = 120 + random() * (WORLD.width - 240);
    const y = 80 + random() * (WORLD.height - 160);
    if (!pointInPolygon(x, y, LAND)) continue;
    if (nearestOnTrack(x, y).distance < ROAD_HALF + 48) continue;
    const roll = random();
    scenery.push({
      x,
      y,
      kind: roll < 0.42 ? "palm" : roll < 0.68 ? "rock" : roll < 0.88 ? "flowers" : "umbrella",
      size: 0.75 + random() * 0.8,
      turn: random() * Math.PI * 2,
      tint: random(),
    });
  }
  return scenery;
}

const SCENERY = buildScenery();

function polygonPath(ctx, points, scale = 1, cx = 1000, cy = 700) {
  ctx.beginPath();
  points.forEach(([x, y], index) => {
    const px = cx + (x - cx) * scale;
    const py = cy + (y - cy) * scale;
    if (index === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
}

function roundedRect(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawOcean(ctx, time) {
  const gradient = ctx.createLinearGradient(0, 0, WORLD.width, WORLD.height);
  gradient.addColorStop(0, "#173d68");
  gradient.addColorStop(0.45, "#177e8c");
  gradient.addColorStop(0.78, "#e98a52");
  gradient.addColorStop(1, "#7c3f63");
  ctx.fillStyle = gradient;
  ctx.fillRect(-500, -500, WORLD.width + 1000, WORLD.height + 1000);

  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.20)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 46; i++) {
    const x = (i * 173) % WORLD.width;
    const y = (i * 271) % WORLD.height;
    const drift = Math.sin(time * 0.7 + i) * 12;
    ctx.beginPath();
    ctx.arc(x + drift, y, 34 + (i % 5) * 13, Math.PI * 0.12, Math.PI * 0.72);
    ctx.stroke();
  }
  const sun = ctx.createRadialGradient(2070, 210, 10, 2070, 210, 330);
  sun.addColorStop(0, "rgba(255,214,130,0.95)");
  sun.addColorStop(0.24, "rgba(255,150,80,0.55)");
  sun.addColorStop(1, "rgba(255,120,80,0)");
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(2070, 210, 330, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLand(ctx) {
  ctx.save();
  ctx.translate(18, 24);
  polygonPath(ctx, LAND, 1.015);
  ctx.fillStyle = "rgba(8,30,55,0.35)";
  ctx.fill();
  ctx.restore();

  polygonPath(ctx, LAND);
  ctx.fillStyle = "#e9cb8e";
  ctx.fill();
  polygonPath(ctx, LAND, 0.955);
  const grass = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  grass.addColorStop(0, "#5da653");
  grass.addColorStop(0.55, "#3f8f57");
  grass.addColorStop(1, "#2f7a4d");
  ctx.fillStyle = grass;
  ctx.fill();

  ctx.fillStyle = "rgba(255,190,105,0.20)";
  for (const [x, y, rx, ry] of [[620, 520, 300, 130], [1420, 760, 340, 150], [1040, 1080, 420, 120]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, -0.25, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPalm(ctx, item) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.turn);
  ctx.scale(item.size, item.size);
  ctx.strokeStyle = "#7a4b26";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 16);
  ctx.quadraticCurveTo(7, 0, 16, -18);
  ctx.stroke();
  ctx.strokeStyle = item.tint > 0.5 ? "#1f7a45" : "#2e9e57";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(16, -18);
    ctx.quadraticCurveTo(
      16 + Math.cos(angle) * 24,
      -18 + Math.sin(angle) * 18 - 8,
      16 + Math.cos(angle) * 42,
      -18 + Math.sin(angle) * 30 + 8,
    );
    ctx.stroke();
  }
  ctx.restore();
}

function drawSceneryItem(ctx, item) {
  if (item.kind === "palm") {
    drawPalm(ctx, item);
    return;
  }
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.turn);
  ctx.scale(item.size, item.size);
  if (item.kind === "rock") {
    ctx.fillStyle = item.tint > 0.5 ? "#8b8f98" : "#747b88";
    ctx.beginPath();
    ctx.moveTo(-20, 12);
    ctx.lineTo(-8, -14);
    ctx.lineTo(14, -18);
    ctx.lineTo(24, 8);
    ctx.lineTo(8, 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.beginPath();
    ctx.moveTo(-8, -14);
    ctx.lineTo(14, -18);
    ctx.lineTo(8, 2);
    ctx.lineTo(-4, 0);
    ctx.closePath();
    ctx.fill();
  } else if (item.kind === "flowers") {
    const colors = ["#ffd166", "#ff6b9a", "#ffffff", "#ff8c42"];
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.arc(Math.cos(i * 2.4) * (8 + i), Math.sin(i * 1.7) * (6 + i * 0.7), 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = item.tint > 0.5 ? "#ff5964" : "#ffd166";
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.arc(0, 0, 28, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#6b4423";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(4, 24);
    ctx.stroke();
  }
  ctx.restore();
}

function trackPath(ctx) {
  ctx.beginPath();
  TRACK_SAMPLES.forEach((sample, index) => {
    if (index === 0) ctx.moveTo(sample.x, sample.y);
    else ctx.lineTo(sample.x, sample.y);
  });
  ctx.closePath();
}

function strokeTrack(ctx, width, style, dash = [], offset = 0) {
  ctx.save();
  ctx.lineWidth = width;
  ctx.strokeStyle = style;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.setLineDash(dash);
  ctx.lineDashOffset = offset;
  trackPath(ctx);
  ctx.stroke();
  ctx.restore();
}

function drawRoad(ctx) {
  strokeTrack(ctx, ROAD_WIDTH + 42, "rgba(92,63,38,0.55)");
  strokeTrack(ctx, ROAD_WIDTH + 20, "#f4f1e8", [30, 30]);
  strokeTrack(ctx, ROAD_WIDTH + 20, "#d93b3b", [30, 30], 30);
  strokeTrack(ctx, ROAD_WIDTH, "#333945");
  strokeTrack(ctx, ROAD_WIDTH - 18, "rgba(255,255,255,0.045)");
  strokeTrack(ctx, 54, "rgba(0,0,0,0.16)");
  strokeTrack(ctx, 4, "rgba(255,255,255,0.58)", [34, 42]);
}

function drawBoostPads(ctx, time) {
  for (const pad of BOOST_PADS) {
    ctx.save();
    ctx.translate(pad.x, pad.y);
    ctx.rotate(pad.angle);
    ctx.shadowColor = "rgba(0,229,255,0.9)";
    ctx.shadowBlur = 18 + Math.sin(time * 6) * 5;
    roundedRect(ctx, -36, -25, 72, 50, 10);
    ctx.fillStyle = "rgba(0,174,239,0.88)";
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#dffaff";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    for (const x of [-18, 2, 22]) {
      ctx.beginPath();
      ctx.moveTo(x - 9, -14);
      ctx.lineTo(x + 7, 0);
      ctx.lineTo(x - 9, 14);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawFinishLine(ctx) {
  const start = pointAtFraction(0);
  ctx.save();
  ctx.translate(start.x, start.y);
  ctx.rotate(start.angle);
  const cell = 13;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 3; col++) {
      ctx.fillStyle = (row + col) % 2 ? "#111318" : "#ffffff";
      ctx.fillRect(-cell * 1.5 + col * cell, -ROAD_HALF + row * cell, cell, cell);
    }
  }
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 3;
  ctx.strokeRect(-cell * 1.5, -ROAD_HALF, cell * 3, ROAD_WIDTH);
  ctx.restore();
}

function drawGantry(ctx) {
  const start = pointAtFraction(0.004);
  ctx.save();
  ctx.translate(start.x, start.y);
  ctx.rotate(start.angle);
  ctx.fillStyle = "#17233f";
  ctx.fillRect(-17, -82, 34, 164);
  ctx.strokeStyle = "#ffb03a";
  ctx.lineWidth = 4;
  ctx.strokeRect(-17, -82, 34, 164);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 19px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.save();
  ctx.rotate(-Math.PI / 2);
  ctx.fillText("SUNSET SWITCHBACK GP", 0, 1);
  ctx.restore();
  ctx.fillStyle = "#ffb03a";
  for (const y of [-82, 82]) {
    ctx.beginPath();
    ctx.arc(0, y, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGrandstand(ctx) {
  ctx.save();
  ctx.translate(455, 1292);
  roundedRect(ctx, -150, -42, 300, 84, 12);
  ctx.fillStyle = "#26365e";
  ctx.fill();
  ctx.fillStyle = "#ff7a1a";
  ctx.fillRect(-150, -42, 300, 16);
  const colors = ["#ffd166", "#ffffff", "#12b5a5", "#ff6b9a", "#2f7df6"];
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 34; i++) {
      ctx.fillStyle = colors[(i + row) % colors.length];
      ctx.beginPath();
      ctx.arc(-136 + i * 8.2, -12 + row * 14, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawLighthouse(ctx, time) {
  ctx.save();
  ctx.translate(205, 315);
  const beamAngle = Math.sin(time * 0.35) * 0.55 - 0.5;
  ctx.save();
  ctx.rotate(beamAngle);
  const beam = ctx.createLinearGradient(0, 0, 330, 0);
  beam.addColorStop(0, "rgba(255,240,170,0.55)");
  beam.addColorStop(1, "rgba(255,240,170,0)");
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(340, -54);
  ctx.lineTo(340, 54);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? "#ffffff" : "#d93b3b";
    ctx.fillRect(-18 + i * 1.5, -72 + i * 24, 36 - i * 3, 24);
  }
  ctx.fillStyle = "#17233f";
  ctx.fillRect(-22, -92, 44, 22);
  ctx.fillStyle = "#ffe9a3";
  ctx.beginPath();
  ctx.arc(0, -81, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawTrackScene(ctx, time) {
  drawOcean(ctx, time);
  drawLand(ctx);
  for (const item of SCENERY) drawSceneryItem(ctx, item);
  drawRoad(ctx);
  drawBoostPads(ctx, time);
  drawFinishLine(ctx);
  drawGrandstand(ctx);
  drawLighthouse(ctx, time);
  drawGantry(ctx);
}
