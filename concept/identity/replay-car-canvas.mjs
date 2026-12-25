// Rasterise the same indexed exterior on browsers without hardware WebGL.
// Only the car's on-screen rectangle needs a depth buffer. In Follow and
// Orbit it can be reused as the recorded world moves around the camera.
import { near } from "./recording-camera.mjs";

const colours = [
  [255, 255, 255], [51, 51, 61], [65, 65, 77], [34, 38, 49],
  [143, 51, 196], [189, 195, 207], [99, 106, 120], [28, 30, 34],
];

export function canvasCar(data, paint) {
  const [count, size] = new Uint32Array(data, 0, 2);
  const inputs = new DataView(data, 8, count * 16);
  const indices = new Uint16Array(data, 8 + count * 16, size);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const w = paint.naturalWidth, h = paint.naturalHeight;
  canvas.width = w;
  canvas.height = h;
  ctx.drawImage(paint, 0, 0);
  const texture = ctx.getImageData(0, 0, w, h).data;

  const vertices = new Float32Array(count * 3);
  const tint = new Float32Array(count * 3);
  const decal = new Uint8Array(count);
  const u = new Float32Array(count), v = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const start = i * 16;
    const nx = inputs.getInt8(start + 6) / 127;
    const ny = inputs.getInt8(start + 7) / 127;
    const nz = inputs.getInt8(start + 8) / 127;
    const sunlight = Math.max(0, -0.47 * nx + 0.25 * ny + 0.87 * nz);
    const ao = 0.56 + 0.44 * Math.sqrt(inputs.getUint8(start + 9) / 255);
    const material = inputs.getUint8(start + 14);
    const shine = (material === 7 ? 14 : 34) * sunlight ** 10;
    for (let axis = 0; axis < 3; axis++) {
      vertices[3 * i + axis] = inputs.getInt16(start + 2 * axis, true) / 1000;
      const light = (0.62 + axis * 0.04 + 0.18 * nz + 0.35 * sunlight) * ao;
      tint[3 * i + axis] = material ? colours[material][axis] * light + shine : light;
    }
    decal[i] = Number(!material);
    u[i] = inputs.getUint16(start + 10, true) / 65535 * (w - 1);
    v[i] = inputs.getUint16(start + 12, true) / 65535 * (h - 1);
  }

  const sx = new Float32Array(count), sy = new Float32Array(count), iz = new Float32Array(count);
  let image, depths, left, top, width, height, ratio;

  function render(m, camera) {
    ratio = Math.max(2, devicePixelRatio);
    const halfW = camera.width * ratio / 2, halfH = camera.height * ratio / 2;
    const focal = camera.focal * ratio;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0, j = 0; i < count; i++, j += 3) {
      const x = vertices[j], y = vertices[j + 1], z = vertices[j + 2];
      const d = m[8] * x + m[9] * y + m[10] * z + m[11];
      if (d < near) {
        iz[i] = 0;
        continue;
      }
      iz[i] = 1 / d;
      const a = halfW + (m[0] * x + m[1] * y + m[2] * z + m[3]) * focal / d;
      const b = halfH - (m[4] * x + m[5] * y + m[6] * z + m[7]) * focal / d;
      sx[i] = a;
      sy[i] = b;
      x0 = Math.min(x0, a);
      x1 = Math.max(x1, a);
      y0 = Math.min(y0, b);
      y1 = Math.max(y1, b);
    }
    left = Math.max(0, Math.floor(x0));
    top = Math.max(0, Math.floor(y0));
    width = Math.min(Math.ceil(x1) + 1, Math.round(halfW * 2)) - left;
    height = Math.min(Math.ceil(y1) + 1, Math.round(halfH * 2)) - top;
    if (width <= 0 || height <= 0) return;
    if (!image || width > canvas.width || height > canvas.height) {
      canvas.width = image ? Math.max(width, canvas.width) : width;
      canvas.height = image ? Math.max(height, canvas.height) : height;
      image = ctx.createImageData(canvas.width, canvas.height);
      depths = new Float32Array(canvas.width * canvas.height);
    }
    const stride = canvas.width, rgba = image.data;
    rgba.fill(0, 0, height * stride * 4);
    depths.fill(0, 0, height * stride);
    // Sort each triangle vertically. Walking its two edges visits only
    // covered pixels, even for long, narrow polygons viewed side-on.
    for (let i = 0; i < indices.length; i += 3) {
      let a = indices[i], b = indices[i + 1], c = indices[i + 2];
      if (!iz[a] || !iz[b] || !iz[c]) continue;
      if (sy[a] > sy[b]) { const t = a; a = b; b = t; }
      if (sy[b] > sy[c]) { const t = b; b = c; c = t; }
      if (sy[a] > sy[b]) { const t = a; a = b; b = t; }
      const ax = sx[a], ay = sy[a], bx = sx[b], by = sy[b], cx = sx[c], cy = sy[c];
      const minY = Math.max(top, Math.ceil(ay)), maxY = Math.min(top + height, Math.ceil(cy));
      if (minY >= maxY) continue;
      const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (!det) continue;
      const da = (by - cy) / det, db = (cy - ay) / det;
      const ea = (cx - bx) / det, eb = (ax - cx) / det;
      const ab = (bx - ax) / (by - ay), bc = (cx - bx) / (cy - by), ac = (cx - ax) / (cy - ay);
      const za = iz[a], zb = iz[b], zc = iz[c];
      const dz = (za - zc) * da + (zb - zc) * db;
      for (let y = minY; y < maxY; y++) {
        const start = ax + (y - ay) * ac;
        const end = y < by ? ax + (y - ay) * ab : bx + (y - by) * bc;
        const x0 = Math.max(left, Math.ceil(Math.min(start, end)));
        const x1 = Math.min(left + width, Math.ceil(Math.max(start, end)));
        const base = (y - top) * stride - left;
        let p = (x0 - cx) * da + (y - cy) * ea;
        let q = (x0 - cx) * db + (y - cy) * eb;
        let depth = zc + (za - zc) * p + (zb - zc) * q;
        for (let pixel = base + x0; pixel < base + x1; pixel++, depth += dz, p += da, q += db) {
          if (depth <= depths[pixel]) continue;
          depths[pixel] = depth;
          const r = 1 - p - q;
          let texel = 0;
          if (decal[a]) {
            const tx = Math.round((u[a] * p * za + u[b] * q * zb + u[c] * r * zc) / depth);
            const ty = Math.round((v[a] * p * za + v[b] * q * zb + v[c] * r * zc) / depth);
            texel = (ty * w + tx) * 4;
          }
          for (let ch = 0; ch < 3; ch++) {
            const value = tint[a * 3 + ch] * p + tint[b * 3 + ch] * q + tint[c * 3 + ch] * r;
            rgba[4 * pixel + ch] = decal[a] ? value * texture[texel + ch] : value;
          }
          rgba[4 * pixel + 3] = 255;
        }
      }
    }
    ctx.putImageData(image, 0, 0, 0, 0, width, height);
  }
  return (target, matrix, camera, changed) => {
    if (changed) render(matrix, camera);
    if (width > 0 && height > 0)
      target.drawImage(canvas, 0, 0, width, height, left / ratio, top / ratio, width / ratio, height / ratio);
  };
}
