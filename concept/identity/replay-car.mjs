// A48's public exterior, in metres relative to the scanner's ground point.
// The display buffer contains no parts hierarchy, rig or source scene.
import { accelerated } from "./replay-points.mjs";
import { canvasCar } from "./replay-car-canvas.mjs";
import { near } from "./recording-camera.mjs";
import { compose, transform } from "./replay-camera.mjs";

// Scale the exterior and its shadows about the car's centre on the road.
const displayScale = 0.85;
const centreY = 0.63;
const modelToVehicle = [
  displayScale, 0, 0, 0,
  0, displayScale, 0, centreY * (1 - displayScale),
  0, 0, displayScale, 0,
];

const vertex = `
  attribute vec3 position, normal;
  attribute float exposure, material;
  attribute vec2 uv;
  uniform vec4 eye[3];
  uniform vec2 scale;
  uniform float clipNear;
  varying vec3 n, toEye;
  varying vec2 decal;
  varying float ao, kind;
  void main() {
    vec4 p = vec4(position * 0.001, 1.);
    vec3 v = vec3(dot(eye[0], p), dot(eye[1], p), dot(eye[2], p));
    gl_Position = vec4(v.xy * scale, v.z - 2. * clipNear, v.z);
    n = normal;
    toEye = -(v.x * eye[0].xyz + v.y * eye[1].xyz + v.z * eye[2].xyz);
    decal = uv;
    ao = exposure;
    kind = material;
  }
`;

const fragment = `
  precision highp float;
  varying vec3 n, toEye;
  varying vec2 decal;
  varying float ao, kind;
  uniform sampler2D artwork;
  void main() {
    vec3 N = normalize(n);
    vec3 V = normalize(toEye);
    vec3 L = normalize(vec3(-0.47, 0.25, 0.87));
    vec3 base = texture2D(artwork, decal).rgb;
    if (kind > 6.5) base = vec3(.11,.117,.135);
    else if (kind > 5.5) base = vec3(.39,.415,.47);
    else if (kind > 4.5) base = vec3(.74,.765,.81);
    else if (kind > 3.5) base = vec3(.56,.20,.77);
    else if (kind > 2.5) base = vec3(.135,.15,.19);
    else if (kind > 1.5) base = vec3(.255,.255,.30);
    else if (kind > .5) base = vec3(.20,.20,.24);
    float lit = max(dot(N,L), 0.);
    float sky = .5 + .5 * N.z;
    float rim = pow(1. - clamp(dot(N,V), 0., 1.), 3.);
    float gloss = pow(max(0.,dot(N,normalize(L+V))), kind > 6.5 ? 9. : 38.);
    float metallic = step(4.5, kind) * (1. - step(6.5, kind));
    float shine = kind > 6.5 ? .055 : .17 + metallic * .33;
    vec3 fill = vec3(.86,.92,1.) * (.49 + .36 * sky);
    vec3 rgb = base * (fill + vec3(.37,.35,.32) * lit);
    rgb += vec3(.85,.91,1.) * (gloss * shine + rim * (.085 + .13 * sky));
    gl_FragColor = vec4(rgb * (.56 + .44 * sqrt(ao)), 1.);
  }
`;

function carProgram(gl, data, paint) {
  const [count, indices] = new Uint32Array(data, 0, 2);
  const offset = 8 + count * 16;
  if (!count || !indices || offset + indices * 2 !== data.byteLength) throw new Error("Invalid A48 mesh");
  const program = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(data, 8, count * 16), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(data, offset, indices), gl.STATIC_DRAW);
  function attribute(name, size, type, normalized, start) {
    const slot = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, size, type, normalized, 16, start);
  }
  attribute("position", 3, gl.SHORT, false, 0);
  attribute("normal", 3, gl.BYTE, true, 6);
  attribute("exposure", 1, gl.UNSIGNED_BYTE, true, 9);
  attribute("uv", 2, gl.UNSIGNED_SHORT, true, 10);
  attribute("material", 1, gl.UNSIGNED_BYTE, false, 14);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paint);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext) {
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  } else {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  }
  gl.enable(gl.DEPTH_TEST);
  gl.uniform1f(gl.getUniformLocation(program, "clipNear"), near);
  const eye = gl.getUniformLocation(program, "eye[0]"), scale = gl.getUniformLocation(program, "scale");
  return (matrix, { width, height, focal }) => {
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform4fv(eye, matrix);
    gl.uniform2f(scale, 2 * focal / width, 2 * focal / height);
    gl.drawElements(gl.TRIANGLES, indices, gl.UNSIGNED_SHORT, 0);
  };
}

// Project the contact shadow on the same plane as the tyres.
function shadow(ctx, camera, matrix, x, y, w, h, opacity) {
  const origin = transform(matrix, x, y, 0);
  if (origin[2] < near) return;
  const [cx, cy] = camera.project(origin);
  const [ax, ay] = camera.project(transform(matrix, x + 0.1, y, 0));
  const [bx, by] = camera.project(transform(matrix, x, y + 0.1, 0));
  ctx.save();
  ctx.transform((ax - cx) * 10 * w, (ay - cy) * 10 * w, (bx - cx) * 10 * h, (by - cy) * 10 * h, cx, cy);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  gradient.addColorStop(0, "rgba(3, 10, 22, " + opacity + ")");
  gradient.addColorStop(1, "rgba(3, 10, 22, 0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function locator(ctx, camera, matrix, light, arrow) {
  const centre = transform(matrix, 0, centreY, 0.2);
  if (centre[2] < near) return;
  const [x, y] = camera.project(centre);
  const [u, v] = camera.project(transform(matrix, 0, 1.6, 0.2));
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fillStyle = light ? "#ffffffec" : "#0a192bd9";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = light ? "#49307a" : "#d9cbff";
  ctx.stroke();
  if (arrow) {
    ctx.rotate(Math.atan2(v - y, u - x) + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(8, 8);
    ctx.lineTo(0, 5);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fill();
  }
  ctx.restore();
}

export function carLayer(ctx, redraw, loadMesh) {
  const layer = document.createElement("canvas");
  layer.className = "car-layer";
  layer.setAttribute("aria-hidden", "true");
  layer.hidden = true;
  ctx.canvas.after(layer);
  const options = { alpha: true, antialias: true, failIfMajorPerformanceCaveat: true };
  const gl = layer.getContext("webgl2", options) || layer.getContext("webgl", options);
  let model, draw, fallback, last;
  function prepare() {
    if (!model) return;
    draw = null;
    if (accelerated(gl)) {
      try {
        draw = carProgram(gl, ...model);
      } catch {
        // The same indexed triangles and paint can be drawn in software.
      }
    }
    if (!draw) {
      try {
        fallback ??= canvasCar(...model);
      } catch {
        // The heading marker still works if neither renderer is available.
      }
    }
    last = null;
    redraw();
  }
  const paint = new Image();
  paint.src = new URL("cars/a48-paint.webp", import.meta.url);
  Promise.all([loadMesh(), paint.decode().then(() => paint)]).then(assets => {
    model = assets;
    prepare();
  }).catch(() => { /* Keep the heading marker if this optional asset fails. */ });
  layer.addEventListener("webglcontextlost", e => {
    e.preventDefault();
    layer.hidden = true;
    prepare();
  });
  layer.addEventListener("webglcontextrestored", prepare);
  return {
    reset() {
      last = null;
      layer.hidden = true;
    },
    draw(camera, light) {
      const matrix = compose(camera.vehicle, modelToVehicle);
      const depth = transform(matrix, 0, centreY, 0.2)[2];
      const ready = draw || fallback;
      if (depth > 0 && (!ready || camera.focal / depth < 12))
        locator(ctx, camera, matrix, light, !ready);
      if (!ready) return;
      shadow(ctx, camera, matrix, 0, 0.54, 0.97, 1.98, 0.52);
      for (const x of [-0.6, 0.6])
        for (const y of [-0.43, 1.105]) shadow(ctx, camera, matrix, x, y, 0.24, 0.38, 0.86);
      const { width, height } = ctx.canvas;
      const changed = last?.width !== width || last.height !== height ||
        !matrix.every((v, i) => v === last.matrix[i]);
      if (!draw) fallback(ctx, matrix, camera, changed);
      else if (changed) {
        if (layer.width !== width) layer.width = width;
        if (layer.height !== height) layer.height = height;
        layer.hidden = false;
        draw(matrix, camera);
      }
      last = { width, height, matrix };
    },
  };
}
