// Screen-space interface: top race bar, countdown, start panel and
// results panel. It stays at the edges so the road remains readable.

import { formatRaceTime } from "./math-utils.js";
import { TOTAL_LAPS } from "./track-layout.js";
import { displayLap, ranking } from "./race-state.js";
import { speedKmh } from "./car-physics.js";

export const START_BUTTON = { x: 490, y: 486, w: 300, h: 62 };
export const RESTART_BUTTON = { x: 490, y: 574, w: 300, h: 56 };

function roundedRect(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function statBox(ctx, x, label, value, accent = "#ffffff") {
  roundedRect(ctx, x, 12, 118, 52, 12);
  ctx.fillStyle = "rgba(255,255,255,0.10)";
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.68)";
  ctx.font = "800 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(label, x + 59, 30);
  ctx.fillStyle = accent;
  ctx.font = "900 25px system-ui, sans-serif";
  ctx.fillText(value, x + 59, 56);
}

export function drawHud(ctx, race, player) {
  const bar = ctx.createLinearGradient(0, 0, 1280, 76);
  bar.addColorStop(0, "rgba(9,18,40,0.92)");
  bar.addColorStop(0.62, "rgba(54,28,62,0.90)");
  bar.addColorStop(1, "rgba(122,48,48,0.90)");
  ctx.fillStyle = bar;
  ctx.fillRect(0, 0, 1280, 76);
  ctx.fillStyle = "#ffb03a";
  ctx.fillRect(0, 76, 1280, 4);

  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "950 27px system-ui, sans-serif";
  ctx.fillText("SUNSET SWITCHBACK GP", 24, 34);
  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.font = "700 15px system-ui, sans-serif";
  ctx.fillText("Coastal circuit · boost pads · drift the switchbacks", 25, 58);

  statBox(ctx, 548, "LAP", `${displayLap(player)}/${TOTAL_LAPS}`);
  statBox(ctx, 678, "POSITION", `${player.position}/6`, "#ffd166");
  statBox(ctx, 808, "TIME", formatRaceTime(race.time));

  roundedRect(ctx, 950, 10, 306, 56, 14);
  ctx.fillStyle = player.boostTimer > 0 ? "#ff7a1a" : "rgba(255,255,255,0.12)";
  ctx.fill();
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffffff";
  ctx.font = "950 38px system-ui, sans-serif";
  ctx.fillText(String(speedKmh(player)), 1168, 52);
  ctx.font = "850 17px system-ui, sans-serif";
  ctx.fillText("km/h", 1238, 52);
  ctx.textAlign = "left";
  ctx.font = "850 13px system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.fillText(player.boostTimer > 0 ? "BOOST!" : "SPEED", 968, 32);

  roundedRect(ctx, 18, 676, 470, 32, 16);
  ctx.fillStyle = "rgba(9,18,40,0.72)";
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "750 15px system-ui, sans-serif";
  ctx.fillText("Arrows / WASD drive · Space drift · M mute", 36, 697);
}

export function drawCountdown(ctx, race) {
  if (race.phase !== "countdown") return;
  const value = Math.ceil(race.countdown);
  ctx.save();
  ctx.textAlign = "center";
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = value <= 3 - i ? "#ff4747" : "rgba(255,255,255,0.28)";
    ctx.beginPath();
    ctx.arc(580 + i * 60, 150, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(9,18,40,0.65)";
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  ctx.font = "950 96px system-ui, sans-serif";
  ctx.lineWidth = 12;
  ctx.strokeStyle = "rgba(9,18,40,0.72)";
  const label = value > 0 ? String(value) : "GO!";
  ctx.strokeText(label, 640, 285);
  ctx.fillStyle = value > 0 ? "#ffffff" : "#7dff8a";
  ctx.fillText(label, 640, 285);
  ctx.restore();
}

function drawButton(ctx, button, label) {
  const gradient = ctx.createLinearGradient(button.x, button.y, button.x + button.w, button.y);
  gradient.addColorStop(0, "#ff7a1a");
  gradient.addColorStop(1, "#ffb03a");
  roundedRect(ctx, button.x, button.y, button.w, button.h, 16);
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "#241126";
  ctx.font = "950 25px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, button.x + button.w / 2, button.y + button.h / 2 + 1);
  ctx.textBaseline = "alphabetic";
}

export function drawStartPanel(ctx) {
  ctx.fillStyle = "rgba(8,14,32,0.42)";
  ctx.fillRect(0, 80, 1280, 640);
  roundedRect(ctx, 330, 132, 620, 448, 26);
  ctx.fillStyle = "rgba(13,24,52,0.94)";
  ctx.fill();
  ctx.strokeStyle = "#ffb03a";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "950 46px system-ui, sans-serif";
  ctx.fillText("SUNSET SWITCHBACK GP", 640, 205);
  ctx.fillStyle = "#ffd166";
  ctx.font = "850 21px system-ui, sans-serif";
  ctx.fillText("3 laps · 6 cars · one coastal sunset", 640, 242);
  ctx.fillStyle = "rgba(255,255,255,0.86)";
  ctx.font = "650 19px system-ui, sans-serif";
  ctx.fillText("Brake early for the folded middle sector, drift the hairpins,", 640, 292);
  ctx.fillText("hit the blue boost pads and keep the field behind you.", 640, 320);

  const controls = [
    ["↑ / W", "Accelerate"],
    ["← → / A D", "Steer"],
    ["↓ / S", "Brake / reverse"],
    ["Space", "Handbrake drift"],
  ];
  controls.forEach(([key, action], index) => {
    const x = 430 + (index % 2) * 250;
    const y = 372 + Math.floor(index / 2) * 48;
    roundedRect(ctx, x - 92, y - 27, 104, 36, 9);
    ctx.fillStyle = "rgba(255,255,255,0.13)";
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "850 16px system-ui, sans-serif";
    ctx.fillText(key, x - 40, y - 3);
    ctx.textAlign = "left";
    ctx.font = "650 16px system-ui, sans-serif";
    ctx.fillText(action, x + 24, y - 3);
    ctx.textAlign = "center";
  });
  drawButton(ctx, START_BUTTON, "START RACE");
}

export function drawResultsPanel(ctx, race) {
  if (race.phase !== "finished") return;
  const results = race.results ?? ranking(race);
  ctx.fillStyle = "rgba(8,14,32,0.38)";
  ctx.fillRect(0, 80, 1280, 640);
  roundedRect(ctx, 340, 112, 600, 540, 26);
  ctx.fillStyle = "rgba(13,24,52,0.96)";
  ctx.fill();
  ctx.strokeStyle = "#ffb03a";
  ctx.lineWidth = 4;
  ctx.stroke();

  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = i % 2 ? "#111318" : "#ffffff";
    ctx.fillRect(364 + i * 23, 132, 23, 18);
    ctx.fillStyle = i % 2 ? "#ffffff" : "#111318";
    ctx.fillRect(364 + i * 23, 150, 23, 18);
  }
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "950 42px system-ui, sans-serif";
  ctx.fillText("FINISH", 640, 218);
  const player = results.find((car) => car.isPlayer);
  ctx.fillStyle = "#ffd166";
  ctx.font = "850 20px system-ui, sans-serif";
  ctx.fillText(`You finished P${player.position} in ${formatRaceTime(player.finishTime)}`, 640, 250);

  results.forEach((car, index) => {
    const y = 292 + index * 43;
    roundedRect(ctx, 392, y - 29, 496, 38, 11);
    ctx.fillStyle = car.isPlayer ? "rgba(255,122,26,0.34)" : "rgba(255,255,255,0.08)";
    ctx.fill();
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 20px system-ui, sans-serif";
    ctx.fillText(`${index + 1}.`, 414, y - 3);
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.arc(458, y - 10, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(`${car.driver} · ${car.name}`, 480, y - 3);
    ctx.textAlign = "right";
    ctx.font = "750 18px system-ui, sans-serif";
    const detail = car.finished
      ? formatRaceTime(car.finishTime)
      : `Lap ${displayLap(car)}/${TOTAL_LAPS}`;
    ctx.fillText(detail, 862, y - 3);
  });
  drawButton(ctx, RESTART_BUTTON, "RACE AGAIN");
}

export function drawBoostStreaks(ctx, player, time) {
  if (player.boostTimer <= 0) return;
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  for (let i = 0; i < 18; i++) {
    const y = 110 + ((i * 67 + time * 900) % 560);
    const x = i % 2 ? 1180 : 20;
    const length = 54 + (i % 4) * 18;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (i % 2 ? length : -length), y + 8);
    ctx.stroke();
  }
  ctx.restore();
}
