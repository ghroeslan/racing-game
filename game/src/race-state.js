// Race state: grid, countdown, checkpoint-honest laps, positions, effects
// and the finish. Rendering and input live elsewhere.

import { clamp, seededRandom } from "./math-utils.js";
import {
  CHECKPOINT_FRACTIONS,
  ROAD_HALF,
  TOTAL_LAPS,
  TRACK_LENGTH,
  boostPadAt,
  nearestOnTrack,
  pointAtDistance,
  pointAtFraction,
  wrapTrackDistance,
} from "./track-layout.js";
import { createCar, forwardSpeed, updateCar } from "./car-physics.js";
import { computeAiControls } from "./ai-drivers.js";

const CAR_DEFINITIONS = [
  { name: "Mira", driver: "You", color: "#ff7a1a", accent: "#ffe3b3", shape: "wedge", isPlayer: true, lane: -16, skill: 1, phase: 0.4 },
  { name: "Kiko", driver: "Kiko", color: "#12b5a5", accent: "#d8fff8", shape: "round", lane: 18, skill: 0.985, phase: 1.7, topSpeedFactor: 0.99 },
  { name: "Vex", driver: "Vex", color: "#d9368f", accent: "#ffd3ea", shape: "formula", lane: -8, skill: 1.005, phase: 3.1, accelFactor: 1.04 },
  { name: "Bimo", driver: "Bimo", color: "#ffc21c", accent: "#5b3a00", shape: "hatch", lane: 24, skill: 0.965, phase: 4.4, topSpeedFactor: 0.985 },
  { name: "Sora", driver: "Sora", color: "#2f7df6", accent: "#dceeff", shape: "coupe", lane: -24, skill: 0.995, phase: 5.6, accelFactor: 1.02 },
  { name: "Rimba", driver: "Rimba", color: "#58b947", accent: "#eaffdf", shape: "buggy", lane: 8, skill: 0.955, phase: 2.5, topSpeedFactor: 0.975 },
];

export function createRace() {
  const race = {
    phase: "menu",
    time: 0,
    countdown: 0,
    countdownSecond: 4,
    cars: CAR_DEFINITIONS.map(createCar),
    tyreMarks: [],
    smoke: [],
    confetti: [],
    events: [],
    results: null,
    winner: null,
  };
  resetRace(race, "menu");
  return race;
}

export function resetRace(race, phase = "countdown") {
  race.phase = phase;
  race.time = 0;
  race.countdown = phase === "countdown" ? 3.4 : 0;
  race.countdownSecond = 4;
  race.tyreMarks = [];
  race.smoke = [];
  race.confetti = [];
  race.events = [];
  race.results = null;
  race.winner = null;
  const gridOrder = [2, 4, 0, 1, 5, 3];
  gridOrder.forEach((carIndex, slot) => {
    const car = race.cars[carIndex];
    const row = Math.floor(slot / 2);
    const lane = slot % 2 === 0 ? -24 : 24;
    placeCarOnTrack(race, carIndex, 0, lane, 0, 1);
    const back = 46 + row * 62;
    const spot = pointAtDistance(-back, lane);
    car.x = spot.x;
    car.y = spot.y;
    car.angle = spot.angle;
    car.progressDistance = wrapTrackDistance(-back);
    car.raceDistance = -back;
    car.trackIndex = spot.index;
  });
  updatePositions(race);
}

export function placeCarOnTrack(race, carIndex, fraction, lane, speed, lap = 1) {
  const car = race.cars[carIndex];
  const spot = pointAtFraction(fraction, lane);
  car.x = spot.x;
  car.y = spot.y;
  car.angle = spot.angle;
  car.vx = Math.cos(spot.angle) * speed;
  car.vy = Math.sin(spot.angle) * speed;
  car.lap = lap;
  car.progressDistance = wrapTrackDistance(fraction * TRACK_LENGTH);
  car.raceDistance = (lap - 1) * TRACK_LENGTH + car.progressDistance;
  car.trackIndex = spot.index;
  car.lateral = lane;
  car.nextCheckpoint = CHECKPOINT_FRACTIONS.findIndex((mark) => fraction < mark - 0.001);
  if (car.nextCheckpoint < 0) car.nextCheckpoint = CHECKPOINT_FRACTIONS.length - 1;
  car.finished = false;
  car.finishTime = null;
  car.boostTimer = 0;
  car.boostCooldown = 0;
  return car;
}

export function ranking(race) {
  return [...race.cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.raceDistance - a.raceDistance;
  });
}

function updatePositions(race) {
  ranking(race).forEach((car, index) => {
    car.position = index + 1;
  });
}

function updateProgress(race, car, dt) {
  const nearest = nearestOnTrack(car.x, car.y, car.trackIndex);
  let delta = nearest.progressDistance - car.progressDistance;
  if (delta > TRACK_LENGTH / 2) delta -= TRACK_LENGTH;
  if (delta < -TRACK_LENGTH / 2) delta += TRACK_LENGTH;
  const maxStep = Math.hypot(car.vx, car.vy) * dt * 1.9 + 5;
  if (Math.abs(delta) <= maxStep) {
    car.raceDistance += delta;
    car.progressDistance = nearest.progressDistance;
    car.trackIndex = nearest.index;
  }
  car.lateral = nearest.lateral;
  car.trackDistance = nearest.distance;

  if (!car.finished && delta > 0) {
    const lapBase = (car.lap - 1) * TRACK_LENGTH;
    const threshold = lapBase + CHECKPOINT_FRACTIONS[car.nextCheckpoint] * TRACK_LENGTH;
    if (car.raceDistance >= threshold) {
      if (car.nextCheckpoint === CHECKPOINT_FRACTIONS.length - 1) {
        car.lap += 1;
        car.nextCheckpoint = 0;
        if (car.lap > TOTAL_LAPS) finishCar(race, car);
        else if (car.isPlayer) race.events.push("lap");
      } else {
        car.nextCheckpoint += 1;
      }
    }
  }
  return nearest;
}

function finishCar(race, car) {
  car.finished = true;
  car.finishTime = race.time;
  if (!race.winner) race.winner = car;
  if (car.isPlayer) {
    race.phase = "finished";
    race.results = ranking(race);
    race.events.push("finish");
    spawnConfetti(race, car.x, car.y);
  }
}

function spawnConfetti(race, x, y) {
  const random = seededRandom(20261203);
  const colors = ["#ff7a1a", "#12b5a5", "#ffc21c", "#d9368f", "#ffffff"];
  for (let i = 0; i < 130; i++) {
    race.confetti.push({
      x: x + (random() - 0.5) * 260,
      y: y + (random() - 0.5) * 120,
      vx: (random() - 0.5) * 90,
      vy: -40 - random() * 110,
      size: 4 + random() * 6,
      color: colors[i % colors.length],
      spin: random() * Math.PI,
    });
  }
}

function addEffects(race, car, dt) {
  const speed = Math.abs(forwardSpeed(car));
  if ((car.drifting || car.offTrack) && speed > 150) {
    const rearX = car.x - Math.cos(car.angle) * 17;
    const rearY = car.y - Math.sin(car.angle) * 17;
    const sideX = -Math.sin(car.angle) * 10;
    const sideY = Math.cos(car.angle) * 10;
    race.tyreMarks.push(
      { x1: rearX - sideX, y1: rearY - sideY, x2: rearX - sideX - car.vx * dt, y2: rearY - sideY - car.vy * dt, age: 0 },
      { x1: rearX + sideX, y1: rearY + sideY, x2: rearX + sideX - car.vx * dt, y2: rearY + sideY - car.vy * dt, age: 0 },
    );
    if (race.smoke.length < 240) {
      race.smoke.push({
        x: rearX + (Math.random() - 0.5) * 16,
        y: rearY + (Math.random() - 0.5) * 16,
        vx: -car.vx * 0.12 + (Math.random() - 0.5) * 30,
        vy: -car.vy * 0.12 + (Math.random() - 0.5) * 30,
        radius: 7 + Math.random() * 8,
        age: 0,
        life: 0.75 + Math.random() * 0.5,
        dust: car.offTrack,
      });
    }
  }
  if (race.tyreMarks.length > 1100) race.tyreMarks.splice(0, race.tyreMarks.length - 1100);
}

function resolveCollisions(race) {
  for (let i = 0; i < race.cars.length; i++) {
    for (let j = i + 1; j < race.cars.length; j++) {
      const a = race.cars[i];
      const b = race.cars[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.01 && dist < 36) {
        const push = (36 - dist) / 2;
        const nx = dx / dist;
        const ny = dy / dist;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
        const relative = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (relative < 0) {
          a.vx += nx * relative * 0.42;
          a.vy += ny * relative * 0.42;
          b.vx -= nx * relative * 0.42;
          b.vy -= ny * relative * 0.42;
          if (a.isPlayer || b.isPlayer) race.events.push("scrape");
        }
      }
    }
  }
}

export function updateRace(race, playerControls, dt) {
  race.events = [];
  if (race.phase === "menu") return;
  if (race.phase === "countdown") {
    race.countdown -= dt;
    const second = Math.ceil(race.countdown);
    if (second !== race.countdownSecond && second >= 0) {
      race.countdownSecond = second;
      race.events.push(second === 0 ? "go" : "count");
    }
    if (race.countdown <= 0) race.phase = "racing";
    return;
  }

  if (race.phase === "racing") race.time += dt;
  for (const car of race.cars) {
    const nearest = nearestOnTrack(car.x, car.y, car.trackIndex);
    const surface = {
      offTrack: nearest.distance > ROAD_HALF - 4,
      boost: Boolean(boostPadAt(car.x, car.y)),
    };
    const controls = car.isPlayer && race.phase === "racing"
      ? playerControls
      : computeAiControls(car, race);
    updateCar(car, controls, dt, surface);
    if (car.justBoosted && car.isPlayer) race.events.push("boost");
    updateProgress(race, car, dt);
    addEffects(race, car, dt);
  }
  resolveCollisions(race);
  updatePositions(race);

  for (const mark of race.tyreMarks) mark.age += dt;
  race.tyreMarks = race.tyreMarks.filter((mark) => mark.age < 14);
  for (const puff of race.smoke) {
    puff.age += dt;
    puff.x += puff.vx * dt;
    puff.y += puff.vy * dt;
    puff.radius += 16 * dt;
  }
  race.smoke = race.smoke.filter((puff) => puff.age < puff.life);
  for (const piece of race.confetti) {
    piece.x += piece.vx * dt;
    piece.y += piece.vy * dt;
    piece.vy += 150 * dt;
    piece.spin += dt * 5;
  }
  race.confetti = race.confetti.filter((piece) => piece.y < 1700);
}

export function playerCar(race) {
  return race.cars.find((car) => car.isPlayer);
}

export function displayLap(car) {
  return clamp(car.lap, 1, TOTAL_LAPS);
}
