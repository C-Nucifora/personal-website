import { near } from "./recording-camera.mjs";
import { transform } from "./replay-camera.mjs";

export function roadHeight([a, b, c], x, y) {
  return a * x + b * y + c;
}

// Trackdrive repeats the same labelled map positions in each scan. Verify
// the label in world space before joining its two pavement measurements.
// Sensor detections or a reordered list must never morph into other cones.
export function linkMappedCones(frames, labels) {
  let previous = [];
  for (const [i, { detections }] of labels.entries()) {
    const pose = frames[i].mapFromLaserRowMajor;
    previous = detections.map((cone, j) => {
      if (!pose || cone.baseZ == null) return null;
      const [x, y] = cone.position;
      cone.foot = transform(pose, x, y, cone.baseZ);
      const label = transform(pose, ...cone.position);
      const last = previous[j];
      if (last && last.cone.color === cone.color &&
          label.every((value, axis) => Math.abs(value - last.label[axis]) < 1e-6))
        last.cone.nextFoot = cone.foot;
      return { cone, label };
    });
  }
}

// The exports supply horizontal detections. Their third coordinate can
// be zero at the scanner, or a map label height, never a reliable base.
const paint = {
  blue: ["#76c4ff", "#278dff", "#103e96"],
  yellow: ["#fff49a", "#ffce25", "#9e6100"],
  orange: ["#ffbf81", "#ff762f", "#a33513"],
  unknown: ["#f8ffff", "#c6d2dc", "#56697b"],
};

export function drawCones(ctx, camera, road, detections, classified, light, fraction) {
  const { local, project, width, height, focal } = camera;
  const visible = [];
  for (const { position, color, baseZ, foot, nextFoot } of detections) {
    if (classified && color === "unknown") continue;
    const matrix = foot ? camera.world : local;
    let [x, y, z] = foot ?? position;
    if (!foot) z = baseZ ?? roadHeight(road, x, y);
    else if (nextFoot && fraction) {
      x += (nextFoot[0] - x) * fraction;
      y += (nextFoot[1] - y) * fraction;
      z += (nextFoot[2] - z) * fraction;
    }
    const base = transform(matrix, x, y, z);
    if (base[2] < near) continue;
    const [u, v] = project(base);
    const size = focal / base[2];
    const r = Math.max(2, 0.14 * size);
    if (u < -r || u > width + r || v < -r || v > height + r * 3) continue;
    const [topX, topY] = project(transform(matrix, x, y, z + 0.325));
    visible.push({ topX, topY, u, v, r, depth: base[2], color });
  }
  ctx.save();
  ctx.lineJoin = "round";
  for (const { topX, topY, u, v, r, color } of visible.sort((a, b) => b.depth - a.depth)) {
    const [shine, colour, shade] = paint[color];
    const rise = Math.hypot(topX - u, topY - v);
    ctx.save();
    ctx.translate(u, v);
    ctx.rotate(Math.atan2(topY - v, topX - u) + Math.PI / 2);
    // The contact patch is centred on the projected ground point. Seen
    // from above, the base remains visible even when it hides the taper.
    const ry = Math.max(0.8, r * Math.min(1, 1.12 - rise / (2.4 * r)));
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.15, ry * 1.05, 0, 0, Math.PI * 2);
    ctx.fillStyle = shade;
    ctx.fill();
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = light ? "#12243bb3" : "#061322db";
    ctx.stroke();
    if (rise > r * 0.6) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.83, 0);
      ctx.lineTo(-r * 0.17, -rise);
      ctx.lineTo(r * 0.17, -rise);
      ctx.lineTo(r * 0.83, 0);
      ctx.quadraticCurveTo(0, ry, -r * 0.83, 0);
      ctx.closePath();
      const gradient = ctx.createLinearGradient(-r, 0, r, 0);
      gradient.addColorStop(0, shade);
      gradient.addColorStop(0.35, shine);
      gradient.addColorStop(0.53, colour);
      gradient.addColorStop(1, shade);
      ctx.fillStyle = gradient;
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = light && color === "unknown" ? "#56697b" : colour;
      ctx.beginPath();
      ctx.arc(0, 0, 0.9 * r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}
