// Arcade car physics: velocity is split into forward and sideways parts so
// grip, handbrake drifts, off-track drag and boost pads all read clearly.

import { clamp, lerp } from "./math-utils.js";

export function createCar(definition) {
  return {
    ...definition,
    x: 0,
    y: 0,
    angle: 0,
    vx: 0,
    vy: 0,
    steerVisual: 0,
    lap: 1,
    nextCheckpoint: 0,
    progressDistance: 0,
    raceDistance: 0,
    trackIndex: 0,
    lateral: 0,
    offTrack: false,
    drifting: false,
    boostTimer: 0,
    boostCooldown: 0,
    justBoosted: false,
    finished: false,
    finishTime: null,
    position: 6,
    phase: definition.phase ?? 0,
  };
}

export function forwardSpeed(car) {
  return car.vx * Math.cos(car.angle) + car.vy * Math.sin(car.angle);
}

export function speedKmh(car) {
  return Math.round(Math.abs(forwardSpeed(car)) * 0.42);
}

export function updateCar(car, controls, dt, surface) {
  const throttle = controls.throttle ? 1 : 0;
  const brake = controls.brake ? 1 : 0;
  const steering = clamp(controls.steering || 0, -1, 1);
  const handbrake = Boolean(controls.handbrake);

  let fx = Math.cos(car.angle);
  let fy = Math.sin(car.angle);
  let rx = -fy;
  let ry = fx;
  let vf = car.vx * fx + car.vy * fy;
  let vr = car.vx * rx + car.vy * ry;

  const speedFactor = clamp(Math.abs(vf) / 250, 0, 1) * Math.sign(vf || 1);
  const highSpeedStability = Math.abs(vf) > 430 && !handbrake ? 0.82 : 1;
  const yawRate = steering * (handbrake ? 2.65 : 2.15) * speedFactor * highSpeedStability;
  car.angle += yawRate * dt;
  car.steerVisual = lerp(car.steerVisual, steering, 1 - Math.exp(-10 * dt));

  fx = Math.cos(car.angle);
  fy = Math.sin(car.angle);
  rx = -fy;
  ry = fx;
  vf = car.vx * fx + car.vy * fy;
  vr = car.vx * rx + car.vy * ry;

  car.boostTimer = Math.max(0, car.boostTimer - dt);
  car.boostCooldown = Math.max(0, car.boostCooldown - dt);
  car.justBoosted = false;
  if (surface.boost && car.boostCooldown <= 0 && vf > 60) {
    car.boostTimer = 1.15;
    car.boostCooldown = 2.4;
    car.justBoosted = true;
  }

  const boosting = car.boostTimer > 0;
  const topSpeed = (surface.offTrack ? 235 : 478) * (car.topSpeedFactor ?? 1) + (boosting ? 150 : 0);
  if (throttle) {
    const engine = (boosting ? 560 : 385) * (car.accelFactor ?? 1);
    vf += engine * Math.max(0, 1 - vf / (topSpeed * 1.18)) * dt;
  }
  if (brake) {
    if (vf > 25) vf -= 560 * dt;
    else vf = Math.max(-135, vf - 260 * dt);
  }
  if (handbrake && vf > 40) vf -= 150 * dt;

  const drag = surface.offTrack ? 0.85 : 0.32;
  vf -= vf * drag * dt;
  if (!throttle && !brake) vf -= vf * 0.45 * dt;

  const grip = handbrake ? 1.55 : surface.offTrack ? 4.4 : 7.6;
  vr *= Math.exp(-grip * dt);
  car.drifting = Math.abs(vr) > 68 && Math.abs(vf) > 170;
  car.offTrack = surface.offTrack;

  car.vx = fx * vf + rx * vr;
  car.vy = fy * vf + ry * vr;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
}
