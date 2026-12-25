// A map contains the recorded route followed by three planes of signed
// coordinate differences. The first sensor pose is the grid origin.
export function decodeReplayMap(buffer) {
  const [spacing, frames] = new Float32Array(buffer, 0, 2);
  const offset = 8 + frames * 12;
  const count = (buffer.byteLength - offset) / 6;
  if (!Number.isInteger(frames) || frames < 1 || !Number.isFinite(spacing) ||
      spacing <= 0 || !Number.isInteger(count) || count < 1)
    throw new Error("Invalid LiDAR overview");

  const route = new Float32Array(buffer, 8, frames * 3);
  if (!route.every(Number.isFinite)) throw new Error("Invalid LiDAR route");
  const points = decodeGrid(buffer, offset, count, spacing, route);
  return { points, route };
}

// Do not write the running totals back into the input. A paused seek
// or replay can decode the same frame again from a buffered part.
export function decodeGrid(buffer, offset, count, spacing, origin = [0, 0, 0]) {
  const delta = new Int16Array(buffer, offset, 3 * count);
  const points = new Float32Array(3 * count);
  for (let axis = 0; axis < 3; axis++) {
    const start = axis * count;
    let coord = 0;
    for (let i = 0; i < count; i++) {
      // Int16 addition wraps the differences at row boundaries.
      coord = ((coord + delta[start + i]) << 16) >> 16;
      points[3 * i + axis] = origin[axis] + spacing * coord;
    }
  }
  return points;
}
