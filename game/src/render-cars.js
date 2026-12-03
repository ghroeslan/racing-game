// Car rendering: six distinct silhouettes, tyre marks, drift smoke,
// boost flames and finish confetti.

function roundedRect(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function drawTyreMarks(ctx, marks) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineWidth = 5;
  for (const mark of marks) {
    const alpha = Math.max(0, 0.42 - mark.age * 0.028);
    ctx.strokeStyle = `rgba(12,12,16,${alpha})`;
    ctx.beginPath();
    ctx.moveTo(mark.x1, mark.y1);
    ctx.lineTo(mark.x2, mark.y2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSmoke(ctx, smoke) {
  ctx.save();
  for (const puff of smoke) {
    const fade = 1 - puff.age / puff.life;
    ctx.fillStyle = puff.dust
      ? `rgba(214,178,116,${0.34 * fade})`
      : `rgba(245,248,255,${0.38 * fade})`;
    ctx.beginPath();
    ctx.arc(puff.x, puff.y, puff.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWheel(ctx, x, y, steer = 0, big = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(steer * 0.42);
  roundedRect(ctx, big ? -8 : -7, big ? -5 : -4, big ? 16 : 14, big ? 10 : 8, 3);
  ctx.fillStyle = "#101216";
  ctx.fill();
  ctx.fillStyle = "#cfd6df";
  ctx.beginPath();
  ctx.arc(0, 0, big ? 3.4 : 2.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function bodyPath(ctx, shape) {
  ctx.beginPath();
  if (shape === "wedge") {
    ctx.moveTo(27, 0);
    ctx.lineTo(10, -12);
    ctx.lineTo(-20, -13);
    ctx.lineTo(-25, -7);
    ctx.lineTo(-25, 7);
    ctx.lineTo(-20, 13);
    ctx.lineTo(10, 12);
  } else if (shape === "formula") {
    ctx.moveTo(29, 0);
    ctx.lineTo(12, -6);
    ctx.lineTo(-8, -8);
    ctx.lineTo(-24, -6);
    ctx.lineTo(-24, 6);
    ctx.lineTo(-8, 8);
    ctx.lineTo(12, 6);
  } else if (shape === "hatch") {
    roundedRect(ctx, -24, -13, 49, 26, 8);
    return;
  } else if (shape === "buggy") {
    ctx.moveTo(22, -8);
    ctx.lineTo(8, -13);
    ctx.lineTo(-18, -12);
    ctx.lineTo(-24, 0);
    ctx.lineTo(-18, 12);
    ctx.lineTo(8, 13);
    ctx.lineTo(22, 8);
  } else if (shape === "coupe") {
    ctx.moveTo(26, 0);
    ctx.quadraticCurveTo(18, -13, -2, -13);
    ctx.quadraticCurveTo(-24, -12, -25, 0);
    ctx.quadraticCurveTo(-24, 12, -2, 13);
    ctx.quadraticCurveTo(18, 13, 26, 0);
  } else {
    ctx.ellipse(0, 0, 25, 13, 0, 0, Math.PI * 2);
  }
  ctx.closePath();
}

function drawBoostFlames(ctx, car, time) {
  if (car.boostTimer <= 0) return;
  const flicker = 0.82 + Math.sin(time * 34 + car.phase * 9) * 0.22;
  for (const side of [-7, 7]) {
    const length = 44 * flicker;
    const flame = ctx.createLinearGradient(-24, side, -24 - length, side);
    flame.addColorStop(0, "rgba(255,255,255,0.95)");
    flame.addColorStop(0.35, "rgba(255,176,58,0.92)");
    flame.addColorStop(1, "rgba(255,70,40,0)");
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-23, side - 5);
    ctx.lineTo(-24 - length, side);
    ctx.lineTo(-23, side + 5);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawCar(ctx, car, time) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  drawBoostFlames(ctx, car, time);

  ctx.fillStyle = "rgba(0,0,0,0.30)";
  ctx.beginPath();
  ctx.ellipse(4, 7, 27, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  const bigWheels = car.shape === "formula" || car.shape === "buggy";
  drawWheel(ctx, 15, -13, car.steerVisual, bigWheels);
  drawWheel(ctx, 15, 13, car.steerVisual, bigWheels);
  drawWheel(ctx, -16, -13, 0, bigWheels);
  drawWheel(ctx, -16, 13, 0, bigWheels);

  if (car.shape === "formula") {
    ctx.fillStyle = car.accent;
    roundedRect(ctx, 19, -18, 10, 36, 3);
    ctx.fill();
    roundedRect(ctx, -29, -17, 9, 34, 3);
    ctx.fill();
  }
  if (car.shape === "wedge" || car.shape === "coupe") {
    ctx.fillStyle = "#17233f";
    roundedRect(ctx, -29, -15, 8, 30, 3);
    ctx.fill();
  }

  bodyPath(ctx, car.shape);
  ctx.fillStyle = car.color;
  ctx.fill();
  ctx.lineWidth = car.isPlayer ? 3 : 2;
  ctx.strokeStyle = car.isPlayer ? "#ffffff" : "rgba(10,16,30,0.55)";
  ctx.stroke();

  ctx.fillStyle = car.accent;
  if (car.shape === "buggy") {
    ctx.strokeStyle = car.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-2, 0, 11, Math.PI * 0.15, Math.PI * 1.85);
    ctx.stroke();
  } else {
    roundedRect(ctx, -13, -3, 31, 6, 3);
    ctx.fill();
  }

  ctx.fillStyle = "#162238";
  ctx.beginPath();
  ctx.ellipse(car.shape === "hatch" ? -5 : 1, 0, car.shape === "formula" ? 9 : 12, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(180,225,255,0.75)";
  ctx.beginPath();
  ctx.ellipse(5, -3, 6, 3.4, -0.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(-14, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#17233f";
  ctx.font = "900 10px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(car.name[0], -14, 0.5);

  ctx.fillStyle = "#fff3b0";
  for (const side of [-8, 8]) {
    ctx.beginPath();
    ctx.arc(24, side, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (car.isPlayer) {
    const bob = Math.sin(time * 5) * 3;
    ctx.save();
    ctx.translate(car.x, car.y - 38 + bob);
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#ff7a1a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(-10, -4);
    ctx.lineTo(10, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export function drawCars(ctx, cars, time) {
  const ordered = [...cars].sort((a, b) => Number(a.isPlayer) - Number(b.isPlayer));
  for (const car of ordered) drawCar(ctx, car, time);
}

export function drawConfetti(ctx, confetti) {
  ctx.save();
  for (const piece of confetti) {
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.spin);
    ctx.fillStyle = piece.color;
    ctx.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
    ctx.restore();
  }
  ctx.restore();
}
