import { near } from "./recording-camera.mjs";
import { transform } from "./replay-camera.mjs";

export function roadHeight([a, b, c], x, y) {
  return a * x + b * y + c;
}

// The exports supply horizontal detections. Their third coordinate can
// be zero at the scanner, or a map label height, never a reliable base.
const paint = {
  blue: ["#76c4ff", "#278dff", "#103e96"],
  yellow: ["#fff49a", "#ffce25", "#9e6100"],
  orange: ["#ffbf81", "#ff762f", "#a33513"],
  unknown: ["#f8ffff", "#c6d2dc", "#56697b"],
};

export function drawCones(ctx, camera, road, detections, classified, light) {
  const { local, project, width, height, focal } = camera;
  const visible = [];
  for (const { position: [x, y], color, baseZ } of detections) {
    if (classified && color === "unknown") continue;
    const z = baseZ ?? roadHeight(road, x, y);
    const base = transform(local, x, y, z);
    if (base[2] < near) continue;
    const [u, v] = project(base);
    const size = focal / base[2];
    const r = Math.max(2, 0.14 * size);
    if (u < -r || u > width + r || v < -r || v > height + r * 3) continue;
    visible.push({ x, y, z, u, v, r, depth: base[2], color });
  }
  ctx.save();
  ctx.lineJoin = "round";
  for (const { x, y, z, u, v, r, color } of visible.sort((a, b) => b.depth - a.depth)) {
    const [shine, colour, shade] = paint[color];
    const [topX, topY] = project(transform(local, x, y, z + 0.325));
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
