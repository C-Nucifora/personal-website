import { brotliCompressSync, constants } from "node:zlib";
import { roadHeight } from "../concept/identity/replay-road.mjs";
import { transform } from "../concept/identity/replay-camera.mjs";
import { mapToSensor } from "../concept/identity/recording-camera.mjs";

// A fixed course can repeat the same labels in every sweep. Store them
// once only if the reverse transform recovers every colour and position.
function courseLabels(frames, cones) {
  if (!cones?.[0].detections.length) return;
  const labels = cones[0].detections.map(({ color, position }) => ({
    color, position: transform(frames[0].mapFromLaserRowMajor, ...position),
  }));
  for (const [i, { detections }] of cones.entries()) {
    if (detections.length !== labels.length) return;
    for (const [j, { color, position }] of detections.entries()) {
      if (color !== labels[j].color) return;
      const sensor = mapToSensor(labels[j].position, frames[i].mapFromLaserRowMajor);
      if (!sensor.every((v, axis) => Math.abs(v - position[axis]) < 1e-6)) return;
    }
  }
  return labels;
}

// Fit z = ax + by + c in laser coordinates. The nearby strip of tarmac
// follows the car's roll and pitch. Refit without kerbs and cone returns.
function fitRoad(points) {
  let plane = [0, -0.04, -1.05];
  for (const tolerance of [0.2, 0.08, 0.04]) {
    const [a, b, c] = plane;
    let n = 0, sx = 0, sy = 0, sz = 0, xx = 0, yy = 0, xy = 0, xz = 0, yz = 0;
    for (let i = 0; i < points.length; i += 3) {
      const x = points[i], y = points[i + 1], z = points[i + 2];
      if (Math.abs(x) > 4 || y < 2 || y > 9 || Math.abs(z - (a * x + b * y + c)) > tolerance) continue;
      n++;
      sx += x;
      sy += y;
      sz += z;
      xx += x * x;
      xy += x * y;
      yy += y * y;
      xz += x * z;
      yz += y * z;
    }
    if (n < 3) break;
    xx -= sx * sx / n;
    xy -= sx * sy / n;
    yy -= sy * sy / n;
    xz -= sx * sz / n;
    yz -= sy * sz / n;
    const det = xx * yy - xy * xy;
    if (det <= 0) break;
    const roll = (xz * yy - yz * xy) / det;
    const pitch = (yz * xx - xz * xy) / det;
    plane = [roll, pitch, (sz - sx * roll - sy * pitch) / n];
  }
  return plane;
}

// Use the pavement around each cone, excluding the cone itself. A lower
// quartile keeps passing objects and barriers out of the surface estimate.
function groundCones(points, detections, road, pose, observations) {
  const regions = new Map();
  const key = (x, y) => Math.floor(x) * 65536 + Math.floor(y);
  const samples = detections.map(({ position }) => {
    const [x, y] = position;
    const [u, v] = transform(pose, ...position);
    const id = Math.round(u * 100) + "," + Math.round(v * 100);
    if (!observations.has(id)) observations.set(id, []);
    const sample = { x, y, base: roadHeight(road, x, y), offsets: [], heights: observations.get(id) };
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        const tile = key(x + i, y + j);
        if (!regions.has(tile)) regions.set(tile, []);
        regions.get(tile).push(sample);
      }
    }
    return sample;
  });
  if (!samples.length) return [];
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i], y = points[i + 1];
    const nearby = regions.get(key(x, y));
    if (!nearby) continue;
    const dz = points[i + 2] - roadHeight(road, x, y);
    for (const sample of nearby) {
      const r2 = (x - sample.x) ** 2 + (y - sample.y) ** 2;
      if (r2 >= 0.09 && r2 <= 1) sample.offsets.push(dz);
    }
  }
  return samples.map(({ x, y, base, offsets, heights }) => {
    const tilt = pose[8] * x + pose[9] * y + pose[11];
    const delta = offsets.sort((a, b) => a - b)[Math.floor(offsets.length / 4)];
    if (offsets.length >= 3 && Math.abs(delta) <= 0.08 + Math.hypot(x, y) * 0.025) {
      const z = base + delta;
      heights.push(tilt + pose[10] * z);
      return () => z;
    }
    // A mapped cone may be behind the scanner in this frame. Use its
    // observed world height from other sweeps, or the fitted road plane.
    return () => heights.length ? (heights[Math.floor(heights.length / 2)] - tilt) / pose[10] : base;
  });
}

// The overview spans the whole drive. The denser playback grid is local
// to each sweep. Original quality still uses the untouched Float32 data.
const mapSpacing = 0.2;
const streamSpacing = 0.1;
const base = 65536;
const bias = base / 2;

// The recording stores little-endian XYZ with each byte plane contiguous.
// Decode one frame at a time during the existing streaming integrity check.
function decodeScan(bytes) {
  const xyz = new Float32Array(bytes.length / 4);
  const raw = new Uint8Array(xyz.buffer);
  for (let plane = 0; plane < 4; plane++) {
    const start = plane * xyz.length;
    for (let i = 0; i < xyz.length; i++) raw[4 * i + plane] = bytes[start + i];
  }
  return xyz;
}

function cell(x, y, z, spacing) {
  const a = bias + Math.round(x / spacing);
  const b = bias + Math.round(y / spacing);
  const c = bias + Math.round(z / spacing);
  // Three unsigned 16-bit coordinates fit exactly in one JS number.
  if (!(a >= 0 && a < base && b >= 0 && b < base && c >= 0 && c < base))
    throw new Error("Invalid or out-of-range LiDAR grid position");
  return (a * base + b) * base + c;
}

function addScan(cells, xyz, pose, origin) {
  const scan = new Set();
  const dx = pose[3] - origin[3];
  const dy = pose[7] - origin[7];
  const dz = pose[11] - origin[11];
  for (let i = 0; i < xyz.length; i += 3) {
    const x = xyz[i], y = xyz[i + 1], z = xyz[i + 2];
    scan.add(cell(x, y, z, streamSpacing));
    cells.add(cell(
      pose[0] * x + pose[1] * y + pose[2] * z + dx,
      pose[4] * x + pose[5] * y + pose[6] * z + dy,
      pose[8] * x + pose[9] * y + pose[10] * z + dz, mapSpacing,
    ));
  }
  return scan;
}

function writeGrid(cells, planes) {
  const sorted = Float64Array.from(cells).sort();
  let x = 0, y = 0, z = 0;
  for (let i = 0; i < sorted.length; i++) {
    const key = sorted[i];
    const a = Math.floor(key / (base * base)) - bias;
    const b = Math.floor(key / base) % base - bias;
    const c = key % base - bias;
    planes[i] = a - x;
    planes[i + sorted.length] = b - y;
    planes[i + sorted.length * 2] = c - z;
    x = a;
    y = b;
    z = c;
  }
}

function encode(cells, poses) {
  // Two Float32 header words, then one XYZ scanner position per frame.
  const header = 2 + poses.length * 3;
  const data = new ArrayBuffer(4 * header + 6 * cells.size);
  const track = new Float32Array(data, 0, header);
  track.set([mapSpacing, poses.length]);
  poses.forEach((pose, i) => track.set([pose[3], pose[7], pose[11]], 2 + i * 3));
  writeGrid(cells, new Int16Array(data, 4 * header));
  return brotliCompressSync(new Uint8Array(data));
}

// Group by recorded time so a seek can request the relevant second directly.
// Compress each part as we go. Only one second of uncompressed grids is held.
function replayStream() {
  const chunks = [], frames = [], files = new Map();
  const grids = [];
  let second, byteOffset = 0;
  function flush() {
    if (!grids.length) return;
    const name = `stream-${String(chunks.length).padStart(3, "0")}.bin.br`;
    files.set(name, brotliCompressSync(Buffer.concat(grids), {
      params: { [constants.BROTLI_PARAM_QUALITY]: 5 },
    }));
    chunks.push(name);
    grids.length = 0;
    byteOffset = 0;
  }
  return {
    append({ timeSeconds, mapFromLaserRowMajor, pathEvents }, scan) {
      if (Math.floor(timeSeconds) !== second) flush();
      second = Math.floor(timeSeconds);
      const grid = new Int16Array(3 * scan.size);
      writeGrid(scan, grid);
      frames.push({
        timeSeconds, mapFromLaserRowMajor, pathEvents, chunk: chunks.length,
        pointCount: scan.size, byteOffset, byteLength: grid.byteLength,
      });
      byteOffset += grid.byteLength;
      grids.push(Buffer.from(grid.buffer));
    },
    finish() {
      flush();
      return { files, manifest: { gridSpacing: streamSpacing, frames, chunks } };
    },
  };
}

export function createReplayMap(frames, coneFrames) {
  const poses = frames.map((frame) => frame.mapFromLaserRowMajor);
  if (!poses.every((p) => Array.isArray(p) && p.length === 16 && p.every(Number.isFinite)))
    return null;

  const cells = new Set();
  const stream = replayStream();
  const observations = new Map(), surfaces = [];
  let index = 0;
  let frame;
  let offset = 0;
  return {
    write(bytes) {
      let start = 0;
      while (start < bytes.length) {
        while (frames[index]?.byteLength === 0) stream.append(frames[index++], new Set());
        frame ??= Buffer.allocUnsafe(frames[index].byteLength);
        const count = bytes.copy(frame, offset, start);
        start += count;
        offset += count;
        if (offset === frame.length) {
          const points = decodeScan(frame);
          const pose = poses[index];
          stream.append(frames[index], addScan(cells, points, pose, poses[0]));
          const road = fitRoad(points);
          const detections = coneFrames?.[index].detections ?? [];
          surfaces[index] = { road, bases: groundCones(points, detections, road, pose, observations) };
          index++;
          frame = undefined;
          offset = 0;
        }
      }
    },
    finish() {
      while (frames[index]?.byteLength === 0) stream.append(frames[index++], new Set());
      if (index !== frames.length) throw new Error("Incomplete LiDAR frames");
      for (const heights of observations.values()) heights.sort((a, b) => a - b);
      for (const [i, surface] of surfaces.entries()) {
        if (!surface) continue;
        frames[i].road = surface.road;
        surface.bases.forEach((height, j) => {
          coneFrames[i].detections[j].baseZ = height();
        });
      }
      const playback = stream.finish();
      playback.manifest.courseLabels = courseLabels(frames, coneFrames);
      return { map: encode(cells, poses), stream: playback };
    },
  };
}
