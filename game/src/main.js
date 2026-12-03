// Entry point: canvas, camera, race flow, screenshot scenes and audio cues.

import { clamp, lerp } from "./math-utils.js";
import { WORLD, pointAtFraction } from "./track-layout.js";
import {
  createRace,
  placeCarOnTrack,
  playerCar,
  ranking,
  resetRace,
  updateRace,
} from "./race-state.js";
import { speedKmh } from "./car-physics.js";
import { drawTrackScene } from "./render-track.js";
import { drawCars, drawConfetti, drawSmoke, drawTyreMarks } from "./render-cars.js";
import {
  RESTART_BUTTON,
  START_BUTTON,
  drawBoostStreaks,
  drawCountdown,
  drawHud,
  drawResultsPanel,
  drawStartPanel,
} from "./hud.js";
import { createInput, pointInButton } from "./input.js";
import { createAudio } from "./audio.js";

const WIDTH = 1280;
const HEIGHT = 720;
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const input = createInput(canvas, WIDTH, HEIGHT);
const audio = createAudio();
const race = createRace();
const player = playerCar(race);
const query = new URLSearchParams(window.location.search);
const shot = query.get("shot");
const OVERVIEW = { x: 985, y: 710, zoom: 0.47 };
const camera = { x: OVERVIEW.x, y: OVERVIEW.y, zoom: OVERVIEW.zoom, overview: true };
let lastTimestamp = performance.now();
let lastScrapeAt = 0;

function refreshPositions() {
  ranking(race).forEach((car, index) => {
    car.position = index + 1;
  });
}

function addTrackMarks(startFraction, endFraction, lane) {
  const steps = 26;
  for (let i = 0; i < steps; i++) {
    const a = pointAtFraction(lerp(startFraction, endFraction, i / steps), lane);
    const b = pointAtFraction(lerp(startFraction, endFraction, (i + 1) / steps), lane);
    race.tyreMarks.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, age: i * 0.06 });
    const c = pointAtFraction(lerp(startFraction, endFraction, i / steps), lane + 20);
    const d = pointAtFraction(lerp(startFraction, endFraction, (i + 1) / steps), lane + 20);
    race.tyreMarks.push({ x1: c.x, y1: c.y, x2: d.x, y2: d.y, age: i * 0.06 });
  }
}

function addSmokeAround(car, count, dust = false) {
  for (let i = 0; i < count; i++) {
    race.smoke.push({
      x: car.x - Math.cos(car.angle) * (18 + i * 5) + Math.sin(i * 2.7) * 12,
      y: car.y - Math.sin(car.angle) * (18 + i * 5) + Math.cos(i * 2.1) * 12,
      vx: 0,
      vy: 0,
      radius: 9 + i * 2.2,
      age: i * 0.05,
      life: 1.2,
      dust,
    });
  }
}

function setupShotScene(name) {
  race.phase = "racing";
  race.time = 74.6;
  race.tyreMarks = [];
  race.smoke = [];
  race.confetti = [];
  camera.overview = name === "cover" || name === "finish";
  camera.zoom = camera.overview ? OVERVIEW.zoom : 1.24;

  if (name === "cover") {
    placeCarOnTrack(race, 0, 0.715, -14, 452, 2);
    placeCarOnTrack(race, 1, 0.585, 18, 418, 2);
    placeCarOnTrack(race, 2, 0.805, -20, 438, 2);
    placeCarOnTrack(race, 3, 0.365, 16, 392, 2);
    placeCarOnTrack(race, 4, 0.155, -18, 430, 2);
    placeCarOnTrack(race, 5, 0.925, 14, 405, 2);
    player.boostTimer = 0.75;
    addTrackMarks(0.655, 0.712, -24);
    addSmokeAround(player, 5);
  } else if (name === "corner") {
    race.time = 96.2;
    placeCarOnTrack(race, 0, 0.318, 18, 365, 2);
    placeCarOnTrack(race, 1, 0.302, -20, 348, 2);
    placeCarOnTrack(race, 2, 0.337, -8, 382, 2);
    placeCarOnTrack(race, 3, 0.286, 22, 330, 2);
    placeCarOnTrack(race, 4, 0.355, 24, 398, 2);
    placeCarOnTrack(race, 5, 0.268, -16, 318, 2);
    player.angle += 0.42;
    player.drifting = true;
    player.steerVisual = -0.8;
    addTrackMarks(0.292, 0.318, 6);
    addSmokeAround(player, 10);
  } else if (name === "boost") {
    race.time = 118.8;
    placeCarOnTrack(race, 0, 0.409, 18, 565, 3);
    placeCarOnTrack(race, 1, 0.391, -22, 442, 3);
    placeCarOnTrack(race, 2, 0.431, -12, 455, 3);
    placeCarOnTrack(race, 3, 0.374, 20, 410, 3);
    placeCarOnTrack(race, 4, 0.452, 22, 462, 3);
    placeCarOnTrack(race, 5, 0.356, -18, 398, 3);
    player.boostTimer = 1;
    addTrackMarks(0.386, 0.408, 6);
    addSmokeAround(player, 6);
  } else if (name === "finish") {
    race.phase = "finished";
    race.time = 168.4;
    placeCarOnTrack(race, 0, 0.018, -12, 275, 4);
    placeCarOnTrack(race, 1, 0.965, 20, 390, 3);
    placeCarOnTrack(race, 2, 0.032, 18, 310, 4);
    placeCarOnTrack(race, 3, 0.905, -20, 372, 3);
    placeCarOnTrack(race, 4, 0.048, -24, 330, 4);
    placeCarOnTrack(race, 5, 0.852, 14, 350, 3);
    const finishTimes = [168.4, null, 166.9, null, 171.2, null];
    race.cars.forEach((car, index) => {
      if (finishTimes[index] !== null) {
        car.finished = true;
        car.finishTime = finishTimes[index];
      }
    });
    race.results = ranking(race);
    const colors = ["#ff7a1a", "#12b5a5", "#ffc21c", "#d9368f", "#ffffff"];
    for (let i = 0; i < 110; i++) {
      race.confetti.push({
        x: 360 + (i * 37) % 520,
        y: 980 + (i * 53) % 300,
        vx: 0,
        vy: 0,
        size: 5 + (i % 5),
        color: colors[i % colors.length],
        spin: i * 0.7,
      });
    }
  }
  refreshPositions();
  snapCamera();
}

function snapCamera() {
  if (camera.overview) {
    camera.x = OVERVIEW.x;
    camera.y = OVERVIEW.y;
    camera.zoom = OVERVIEW.zoom;
  } else {
    camera.x = player.x + player.vx * 0.22;
    camera.y = player.y + player.vy * 0.22;
  }
}

function updateCamera(dt) {
  const wantsOverview = race.phase === "menu" || race.phase === "finished";
  camera.overview = wantsOverview;
  const targetZoom = wantsOverview ? OVERVIEW.zoom : race.phase === "countdown" ? 1.02 : 1.18;
  const targetX = wantsOverview ? OVERVIEW.x : player.x + player.vx * 0.24;
  const targetY = wantsOverview ? OVERVIEW.y : player.y + player.vy * 0.24;
  const blend = 1 - Math.exp(-(wantsOverview ? 2.2 : 4.2) * dt);
  camera.x = lerp(camera.x, targetX, blend);
  camera.y = lerp(camera.y, targetY, blend);
  camera.zoom = lerp(camera.zoom, targetZoom, blend);

  if (!wantsOverview) {
    const viewW = WIDTH / camera.zoom;
    const viewH = HEIGHT / camera.zoom;
    camera.x = clamp(camera.x, viewW / 2 - 80, WORLD.width - viewW / 2 + 80);
    camera.y = clamp(camera.y, viewH / 2 - 60, WORLD.height - viewH / 2 + 60);
  }
}

function startRace() {
  audio.ensure();
  resetRace(race, "countdown");
  camera.overview = false;
  snapCamera();
}

function handleUi() {
  const click = input.takeClick();
  const pressed = input.takeStartPressed();
  if (input.takeMutePressed()) audio.toggleMute();
  if (race.phase === "menu" && (pressed || pointInButton(click, START_BUTTON))) startRace();
  else if (race.phase === "finished" && (pressed || pointInButton(click, RESTART_BUTTON))) startRace();
}

function playEvents(now) {
  for (const event of race.events) {
    if (event === "count") audio.count();
    else if (event === "go") audio.go();
    else if (event === "lap") audio.lap();
    else if (event === "boost") audio.boost();
    else if (event === "finish") audio.finish();
    else if (event === "scrape" && now - lastScrapeAt > 180) {
      audio.scrape();
      lastScrapeAt = now;
    }
  }
}

function render(visualTime) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#173d68";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.save();
  ctx.translate(WIDTH / 2, HEIGHT / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
  drawTrackScene(ctx, visualTime);
  drawTyreMarks(ctx, race.tyreMarks);
  drawSmoke(ctx, race.smoke);
  drawCars(ctx, race.cars, visualTime);
  drawConfetti(ctx, race.confetti);
  ctx.restore();

  drawBoostStreaks(ctx, player, visualTime);
  drawHud(ctx, race, player);
  drawCountdown(ctx, race);
  if (race.phase === "menu") drawStartPanel(ctx);
  if (race.phase === "finished") drawResultsPanel(ctx, race);
}

function frame(now) {
  const dt = Math.min(0.033, Math.max(0, (now - lastTimestamp) / 1000));
  lastTimestamp = now;
  if (!shot) {
    handleUi();
    updateRace(race, input.controls(), dt);
    playEvents(now);
    updateCamera(dt);
    audio.engine(clamp(speedKmh(player) / 245, 0, 1), race.phase === "racing" || race.phase === "countdown");
    render(now / 1000);
  } else {
    render(12.5);
  }
  requestAnimationFrame(frame);
}

if (shot) setupShotScene(shot);
else snapCamera();
requestAnimationFrame(frame);
