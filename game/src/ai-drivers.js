// AI drivers follow the racing line, brake for curvature ahead, avoid the
// car in front and rubber-band gently so the field stays in one fight.

import { clamp, wrapAngle } from "./math-utils.js";
import { curvatureAhead, pointAtDistance } from "./track-layout.js";
import { forwardSpeed } from "./car-physics.js";

function targetSpeedFor(car, race) {
  const bendSoon = curvatureAhead(car.progressDistance + 70, 150);
  const bendLater = curvatureAhead(car.progressDistance + 210, 190);
  const bend = Math.max(bendSoon, bendLater * 0.92);
  let target = 478;
  if (bend > 1.05) target = 252;
  else if (bend > 0.78) target = 305;
  else if (bend > 0.52) target = 360;
  else if (bend > 0.32) target = 420;

  const player = race.cars.find((entry) => entry.isPlayer);
  if (player && !car.finished) {
    const gap = player.raceDistance - car.raceDistance;
    target *= clamp(1 + gap / 6500, 0.93, 1.09);
  }
  return target * (car.skill ?? 1);
}

function avoidanceLane(car, race) {
  let offset = 0;
  for (const other of race.cars) {
    if (other === car) continue;
    const dx = other.x - car.x;
    const dy = other.y - car.y;
    const ahead = dx * Math.cos(car.angle) + dy * Math.sin(car.angle);
    const side = dx * -Math.sin(car.angle) + dy * Math.cos(car.angle);
    if (ahead > 8 && ahead < 86 && Math.abs(side) < 30) {
      offset += side >= 0 ? -30 : 30;
    }
  }
  return clamp(offset, -34, 34);
}

export function computeAiControls(car, race) {
  const speed = forwardSpeed(car);
  const lookahead = 105 + Math.max(0, speed) * 0.34;
  const wander = Math.sin(race.time * 0.65 + car.phase) * 9;
  const lane = clamp((car.lane ?? 0) + wander + avoidanceLane(car, race), -36, 36);
  const target = pointAtDistance(car.progressDistance + lookahead, lane);
  const desired = Math.atan2(target.y - car.y, target.x - car.x);
  const diff = wrapAngle(desired - car.angle);
  const targetSpeed = targetSpeedFor(car, race);
  return {
    steering: clamp(diff * 2.35, -1, 1),
    throttle: speed < targetSpeed,
    brake: speed > targetSpeed + 42,
    handbrake: Math.abs(diff) > 0.92 && speed > 315 && (car.skill ?? 1) > 0.97,
  };
}
