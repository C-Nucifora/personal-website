// Both cameras look along +Y with +X to the right. A matrix is three rows
// of four numbers, giving horizontal, vertical and depth coordinates.
import { near } from "./recording-camera.mjs";

export function compose(a, b) {
  const out = new Float32Array(12);
  for (let row = 0; row < 12; row += 4) {
    for (let col = 0; col < 4; col++) {
      out[row + col] = a[row] * b[col] + a[row + 1] * b[col + 4] +
        a[row + 2] * b[col + 8] + (col === 3 ? a[row + 3] : 0);
    }
  }
  return out;
}

function inverse(pose) {
  const rows = [];
  for (let i = 0; i < 3; i++) {
    const x = pose[i], y = pose[i + 4], z = pose[i + 8];
    rows.push(x, y, z, -(x * pose[3] + y * pose[7] + z * pose[11]));
  }
  return rows;
}

export function transform(m, x, y, z) {
  return [
    m[0] * x + m[1] * y + m[2] * z + m[3],
    m[4] * x + m[5] * y + m[6] * z + m[7],
    m[8] * x + m[9] * y + m[10] * z + m[11],
  ];
}

function unit(x, y, z) {
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
}

function cross([x, y, z], [a, b, c]) {
  return [y * c - z * b, z * a - x * c, x * b - y * a];
}

// Rebuild perpendicular axes so transposing the rotation remains a valid
// inverse on a slope and between two successive recorded orientations.
function vehicleAxes(forward, normal, x, y, z) {
  const f = unit(...forward);
  const r = unit(...cross(f, normal));
  const u = cross(r, f);
  return [r[0], f[0], u[0], x, r[1], f[1], u[1], y, r[2], f[2], u[2], z];
}

function ground([a, b, c] = [0, 0, -1.05]) {
  return vehicleAxes([0, 1, b], [-a, -b, 1], 0, 0, c);
}

function carPose(pose, road, next, fraction) {
  const from = compose(pose, ground(road));
  if (!fraction || !next?.mapFromLaserRowMajor) return from;
  const to = compose(next.mapFromLaserRowMajor, ground(next.road));
  const blend = i => from[i] + (to[i] - from[i]) * fraction;
  return vehicleAxes([blend(1), blend(5), blend(9)], [blend(2), blend(6), blend(10)],
    blend(3), blend(7), blend(11));
}

// Fit the driven route, including the turns, rather than distant reflections.
export function routeBounds(route) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < route.length; i++) {
    lo[i % 3] = Math.min(lo[i % 3], route[i]);
    hi[i % 3] = Math.max(hi[i % 3], route[i]);
  }
  return { centre: lo.map((v, i) => (v + hi[i]) / 2), size: lo.map((v, i) => hi[i] - v) };
}

export function cameraState(mode, mapped) {
  return {
    mode, fixed: mapped && mode === "top", zoom: 1, panX: 0, panY: 0,
    yaw: mode === "orbit" ? -0.68 : 0,
    elevation: mode === "top" ? Math.PI / 2 : mode === "orbit" ? 0.52 : 0.34,
    target: mode === "follow" ? [0, 3.9, 0.15] : [0, 0.65, 0.3],
    distance: mode === "follow" ? 10.5 : mode === "top" ? 20 : 7.8,
  };
}

export function projection(state, width, height, pose, map, road, next, fraction) {
  const focal = Math.min(width, height * 1.25);
  let { yaw, distance, target } = state;
  const fixed = Boolean(state.fixed && map && pose);
  if (fixed) {
    const { centre, size: [x, y] } = map.bounds;
    const turn = (width > height) !== (x > y);
    if (turn) yaw -= Math.PI / 2;
    target = centre;
    // Leave a verge on both sides of the trajectory for the cones.
    distance = focal * Math.max(((turn ? y : x) + 12) / width, ((turn ? x : y) + 12) / height);
  }
  const baseDistance = distance;
  distance = Math.max(near, baseDistance / state.zoom);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const up = Math.sin(state.elevation), ahead = Math.cos(state.elevation);
  const row = (x, y, z, d) => [x, y, z, d - x * target[0] - y * target[1] - z * target[2]];
  const eye = new Float32Array([
    ...row(c, -s, 0, state.panX * width * distance / focal),
    ...row(s * up, c * up, ahead, -state.panY * height * distance / focal),
    ...row(s * ahead, c * ahead, -up, distance),
  ]);
  // The scanner data stays at its recorded pose. Only the vehicle and a
  // camera attached to it move between scans. The overview stays fixed.
  const car = pose && carPose(pose, road, next, fraction);
  const world = fixed ? eye : car && compose(eye, inverse(car));
  const vehicle = fixed ? compose(eye, car) : eye;
  const local = world ? compose(world, pose) : compose(eye, inverse(ground(road)));
  function project([x, y, depth]) {
    return [width / 2 + x * focal / depth, height / 2 - y * focal / depth];
  }
  return { local, world, vehicle, fixed, focal, width, height, project, distance: baseDistance };
}
