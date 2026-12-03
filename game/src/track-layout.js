// The Sunset Switchback circuit: a closed coastal loop with a fast bottom
// straight, a folded middle sector and a cliff-top hairpin sequence.

import { clamp, lerp, wrapAngle } from "./math-utils.js";

export const WORLD = { width: 2400, height: 1500 };
export const ROAD_WIDTH = 104;
export const ROAD_HALF = ROAD_WIDTH / 2;
export const TOTAL_LAPS = 3;
export const CHECKPOINT_FRACTIONS = [0.25, 0.5, 0.75, 1];

const CONTROL_POINTS = [
  [520, 1180], [900, 1180], [1220, 1160], [1500, 1080], [1640, 920],
  [1520, 760], [1280, 700], [1120, 780], [980, 920], [820, 900],
  [760, 720], [900, 560], [1120, 500], [1320, 560], [1500, 470],
  [1660, 330], [1560, 190], [1320, 150], [1080, 230], [900, 360],
  [700, 330], [520, 220], [330, 260], [250, 470], [360, 650],
  [300, 850], [360, 1040],
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t +
      (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
      (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    y: 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t +
      (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
      (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  };
}

function buildTrackSamples() {
  const samples = [];
  const perSegment = 30;
  for (let i = 0; i < CONTROL_POINTS.length; i++) {
    const p0 = CONTROL_POINTS[(i - 1 + CONTROL_POINTS.length) % CONTROL_POINTS.length];
    const p1 = CONTROL_POINTS[i];
    const p2 = CONTROL_POINTS[(i + 1) % CONTROL_POINTS.length];
    const p3 = CONTROL_POINTS[(i + 2) % CONTROL_POINTS.length];
    for (let j = 0; j < perSegment; j++) {
      samples.push(catmullRom(p0, p1, p2, p3, j / perSegment));
    }
  }
  let length = 0;
  for (let i = 0; i < samples.length; i++) {
    const here = samples[i];
    const next = samples[(i + 1) % samples.length];
    const prev = samples[(i - 1 + samples.length) % samples.length];
    here.distance = length;
    here.angle = Math.atan2(next.y - prev.y, next.x - prev.x);
    here.normalX = -Math.sin(here.angle);
    here.normalY = Math.cos(here.angle);
    length += Math.hypot(next.x - here.x, next.y - here.y);
  }
  return { samples, length };
}

const built = buildTrackSamples();
export const TRACK_SAMPLES = built.samples;
export const TRACK_LENGTH = built.length;

export function wrapTrackDistance(distance) {
  const wrapped = distance % TRACK_LENGTH;
  return wrapped < 0 ? wrapped + TRACK_LENGTH : wrapped;
}

export function pointAtDistance(distance, lane = 0) {
  const target = wrapTrackDistance(distance);
  let low = 0;
  let high = TRACK_SAMPLES.length - 1;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (TRACK_SAMPLES[mid].distance <= target) low = mid + 1;
    else high = mid;
  }
  const nextIndex = low % TRACK_SAMPLES.length;
  const prevIndex = (nextIndex - 1 + TRACK_SAMPLES.length) % TRACK_SAMPLES.length;
  const prev = TRACK_SAMPLES[prevIndex];
  const next = TRACK_SAMPLES[nextIndex];
  const segmentLength = wrapTrackDistance(next.distance - prev.distance) || 1;
  const t = clamp(wrapTrackDistance(target - prev.distance) / segmentLength, 0, 1);
  const angle = prev.angle + wrapAngle(next.angle - prev.angle) * t;
  return {
    x: lerp(prev.x, next.x, t) + -Math.sin(angle) * lane,
    y: lerp(prev.y, next.y, t) + Math.cos(angle) * lane,
    angle,
    index: prevIndex,
    distance: target,
  };
}

export function pointAtFraction(fraction, lane = 0) {
  return pointAtDistance(fraction * TRACK_LENGTH, lane);
}

export function nearestOnTrack(x, y, aroundIndex = null) {
  const total = TRACK_SAMPLES.length;
  let bestIndex = 0;
  let bestDistanceSq = Infinity;
  const consider = (index) => {
    const sample = TRACK_SAMPLES[index];
    const dx = x - sample.x;
    const dy = y - sample.y;
    const distSq = dx * dx + dy * dy;
    if (distSq < bestDistanceSq) {
      bestDistanceSq = distSq;
      bestIndex = index;
    }
  };
  if (aroundIndex === null || aroundIndex === undefined) {
    for (let i = 0; i < total; i++) consider(i);
  } else {
    // A local window keeps progress honest where the circuit folds back on itself.
    for (let offset = -34; offset <= 34; offset++) {
      consider(((aroundIndex + offset) % total + total) % total);
    }
  }
  const sample = TRACK_SAMPLES[bestIndex];
  const lateral = (x - sample.x) * sample.normalX + (y - sample.y) * sample.normalY;
  return {
    index: bestIndex,
    distance: Math.sqrt(bestDistanceSq),
    lateral,
    progressDistance: sample.distance,
    angle: sample.angle,
  };
}

export function curvatureAhead(distance, ahead) {
  const here = pointAtDistance(distance);
  const there = pointAtDistance(distance + ahead);
  return Math.abs(wrapAngle(there.angle - here.angle));
}

export const BOOST_PADS = [
  { fraction: 0.16, lane: -20 },
  { fraction: 0.41, lane: 18 },
  { fraction: 0.66, lane: -14 },
  { fraction: 0.88, lane: 20 },
].map((pad) => ({ ...pad, ...pointAtFraction(pad.fraction, pad.lane) }));

export function boostPadAt(x, y) {
  for (const pad of BOOST_PADS) {
    if (Math.hypot(x - pad.x, y - pad.y) < 46) return pad;
  }
  return null;
}
