// Sensor-frame projection shared by replay and still selection.
const pitch = 0.21;
const cos = Math.cos(pitch);
const sin = Math.sin(pitch);

export const near = 0.6;
// Measured sensor blind-zone edge in laser_link; applied only to path overlays.
export const pathMinY = 2.4;
export const pathTopics = [
  ["/planned_path_viz", "#7eb6ae", []],
  ["/known_path_optimizer/planned_path", "#eef8f2", [6, 6]],
  ["/path_planner/planned_path", "#eef8f2", [6, 6]],
];

const cameraY = (forward, up) => forward * sin + up * cos;
const cameraDepth = (forward, up) => forward * cos - up * sin;

export function view(x, y, z) {
  const forward = y + 7.5;
  const up = z - 2.7;
  return [x, cameraY(forward, up), cameraDepth(forward, up)];
}

export function mapToSensor([x, y, z], transform) {
  const dx = x - transform[3];
  const dy = y - transform[7];
  const dz = z - transform[11];
  return [
    transform[0] * dx + transform[4] * dy + transform[8] * dz,
    transform[1] * dx + transform[5] * dy + transform[9] * dz,
    transform[2] * dx + transform[6] * dy + transform[10] * dz,
  ];
}

export function mapToView(position, transform) {
  return view(...mapToSensor(position, transform));
}

function clipToMinY(a, b, minY) {
  const t = (minY - a[1]) / (b[1] - a[1]);
  return [a[0] + (b[0] - a[0]) * t, minY, a[2] + (b[2] - a[2]) * t];
}

export function clipPathToSensor(poses, transform, minY = pathMinY) {
  const polylines = [];
  let current;
  let previous;
  for (const { position } of poses) {
    const point = mapToSensor(position, transform);
    if (previous) {
      if (previous[1] >= minY && point[1] >= minY) {
        if (!current) current = [previous, point];
        else current.push(point);
      } else if (previous[1] < minY && point[1] >= minY) {
        const start = clipToMinY(previous, point, minY);
        current = point[1] > minY ? [start, point] : [start];
      } else if (previous[1] >= minY && point[1] < minY) {
        if (previous[1] > minY) {
          const end = clipToMinY(previous, point, minY);
          if (!current) current = [previous, end];
          else current.push(end);
        }
        if (current?.length > 1) polylines.push(current);
        current = undefined;
      }
    }
    previous = point;
  }
  if (current?.length > 1) polylines.push(current);
  return polylines;
}

export function focalLength(width, height) {
  return Math.max(width, height * 1.25) * 0.62;
}

export function project([x, y, depth], width, height, focal) {
  return [width * 0.5 + x * focal / depth, height * 0.41 - y * focal / depth];
}

// Use the same projection as the overlays without allocating two arrays per return.
export function drawCloud(ctx, cloud, width, height, focal, markerScale) {
  const center = width * 0.5;
  const horizon = height * 0.41;
  const minSize = 0.8 * markerScale;
  const maxSize = 3 * markerScale;
  const margin = 4 * markerScale;
  for (let i = 0; i < cloud.length; i += 3) {
    const forward = cloud[i + 1] + 7.5;
    const up = cloud[i + 2] - 2.7;
    const depth = cameraDepth(forward, up);
    if (depth < near) continue;
    const x = center + cloud[i] * focal / depth;
    if (x < -margin || x > width + margin) continue;
    const y = horizon - cameraY(forward, up) * focal / depth;
    if (y < -margin || y > height + margin) continue;
    const size = Math.min(maxSize, Math.max(minSize, (0.034 * focal) / depth));
    ctx.fillRect(x - size / 2, y - size / 2, size, size);
  }
}
