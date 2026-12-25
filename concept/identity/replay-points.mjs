import { near } from "./recording-camera.mjs";

// Use the same camera rows as the Canvas overlays. There is no far cut-off.
const vertex = `
  attribute vec3 position;
  uniform vec4 eye[3];
  uniform vec2 scale;
  uniform vec3 size;
  uniform float clipNear;
  void main() {
    vec4 p = vec4(position, 1.);
    float depth = dot(eye[2], p);
    vec2 screen = vec2(dot(eye[0], p), dot(eye[1], p)) * scale;
    gl_Position = vec4(screen, depth - 2. * clipNear, depth);
    gl_PointSize = clamp(size.x / max(depth, clipNear), size.y, size.z);
  }
`;
const fragment = `
  precision mediump float;
  uniform vec4 colour;
  void main() { gl_FragColor = colour; }
`;

export function accelerated(gl) {
  if (!gl || gl.isContextLost()) return false;
  // Some browsers accept failIfMajorPerformanceCaveat even when they
  // emulate the GPU on the CPU. In that case a single raster pass is faster.
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  return !info || !/SwiftShader|llvmpipe|software rasterizer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
}

function pointProgram(gl) {
  if (!accelerated(gl)) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  const location = (name) => gl.getUniformLocation(program, name);
  gl.uniform1f(location("clipNear"), near);
  const eye = location("eye[0]"), scale = location("scale");
  const size = location("size"), colour = location("colour");
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  const buffers = [gl.createBuffer(), gl.createBuffer()];
  const uploads = [];
  return {
    reset() {
      uploads.length = 0;
      for (const buffer of buffers) {
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, 0, gl.STATIC_DRAW);
      }
    },
    draw(layers, camera, background, ratio) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clearColor(...background);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(scale, 2 * camera.focal / camera.width, 2 * camera.focal / camera.height);
      for (const { points, matrix, rgba, diameter, mapped } of layers) {
        const slot = Number(mapped);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffers[slot]);
        if (uploads[slot] !== points) {
          gl.bufferData(gl.ARRAY_BUFFER, points, mapped ? gl.STATIC_DRAW : gl.STREAM_DRAW);
          uploads[slot] = points;
        }
        gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 0, 0);
        gl.uniform4fv(eye, matrix);
        gl.uniform4fv(colour, rgba);
        gl.uniform3f(size, diameter * camera.focal * ratio, 0.85 * ratio, 3 * ratio);
        gl.drawArrays(gl.POINTS, 0, points.length / 3);
      }
    },
  };
}

// Software fallback for blocked or lost WebGL contexts. Write one bitmap
// instead of making a separate canvas call for every occupied map cell.
function rasterise(ctx, layers, camera, background, ratio, cache) {
  const { width, height } = ctx.canvas;
  if (cache.image?.width !== width || cache.image?.height !== height) {
    cache.image = ctx.createImageData(width, height);
    cache.points = null;
  }
  const image = cache.image;
  const pixels = new Uint32Array(image.data.buffer);
  const pixel = (rgba) => new Uint32Array(Uint8ClampedArray.from(rgba, v => v * 255).buffer)[0];
  const focal = camera.focal * ratio;
  const clear = pixel(background);
  if (!layers[0].mapped) pixels.fill(clear);
  for (const { points, matrix: m, rgba, diameter, mapped } of layers) {
    if (mapped) {
      if (cache.points === points && cache.clear === clear && m.every((v, i) => v === cache.matrix[i])) {
        pixels.set(cache.pixels);
        continue;
      }
      pixels.fill(clear);
    }
    const strength = mapped ? rgba[3] : Math.sqrt(rgba[3]);
    const colour = pixel(background.map((v, i) => i === 3 ? 1 : v + (rgba[i] - v) * strength));
    for (let i = 0; i < points.length; i += 3) {
      const x = points[i], y = points[i + 1], z = points[i + 2];
      const depth = m[8] * x + m[9] * y + m[10] * z + m[11];
      if (depth < near) continue;
      const k = focal / depth;
      const u = width / 2 + (m[0] * x + m[1] * y + m[2] * z + m[3]) * k;
      const v = height / 2 - (m[4] * x + m[5] * y + m[6] * z + m[7]) * k;
      if (u < 0 || v < 0 || u >= width || v >= height) continue;
      const size = Math.round(Math.max(0.85 * ratio, Math.min(3 * ratio, diameter * k)));
      if (size === 1) {
        pixels[Math.floor(v) * width + Math.floor(u)] = colour;
        continue;
      }
      const left = Math.max(0, Math.round(u - size / 2)), top = Math.max(0, Math.round(v - size / 2));
      for (let row = top; row < Math.min(top + size, height); row++)
        for (let col = left; col < Math.min(left + size, width); col++) pixels[row * width + col] = colour;
    }
    // The world camera stays still as the car moves through the overview.
    if (mapped && camera.fixed) {
      if (cache.pixels?.length !== pixels.length) cache.pixels = new Uint32Array(pixels.length);
      cache.pixels.set(pixels);
      Object.assign(cache, { points, matrix: m, clear });
    }
  }
  ctx.putImageData(image, 0, 0);
}

export function pointLayer(ctx, redraw) {
  const layer = document.createElement("canvas");
  layer.className = "cloud-layer";
  layer.setAttribute("aria-hidden", "true");
  ctx.canvas.before(layer);
  const gl = layer.getContext("webgl", {
    alpha: false, depth: false, antialias: false, failIfMajorPerformanceCaveat: true,
  });
  let gpu = gl && pointProgram(gl);
  let cache = {};
  let last;
  layer.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    last = null;
    gpu = null;
    redraw();
  });
  layer.addEventListener("webglcontextrestored", () => {
    last = null;
    gpu = pointProgram(gl);
    redraw();
  });

  return {
    reset() {
      cache = {};
      last = null;
      layer.hidden = true;
      gpu?.reset();
    },
    draw(camera, points, map, light) {
      // Between two scans the car moves through a fixed overview. Keep
      // the previous cloud and repaint only the foreground in that case.
      const { width, height } = ctx.canvas;
      const unchanged = last && points === last.points && map === last.map &&
        light === last.light && width === last.width && height === last.height &&
        camera.local.every((v, i) => v === last.local[i]) &&
        (!map || camera.world.every((v, i) => v === last.world[i]));
      if (gpu) ctx.clearRect(0, 0, camera.width, camera.height);
      if (unchanged) {
        if (!gpu) ctx.putImageData(cache.image, 0, 0);
        return;
      }
      last = { points, map, light, width, height, local: camera.local, world: camera.world };
      const background = light ? [0.898, 0.929, 0.945, 1] : [0.043, 0.122, 0.165, 1];
      const layers = [];
      if (map && camera.world) layers.push({
        points: map.points, matrix: camera.world, diameter: 0.08, mapped: true,
        rgba: light ? [0.40, 0.49, 0.58, 0.29] : [0.44, 0.56, 0.65, 0.28],
      });
      layers.push({
        points, matrix: camera.local, diameter: 0.034, mapped: false,
        rgba: light ? [0, 0.34, 0.28, map ? 0.88 : 0.58] : [0.38, 1, 0.82, map ? 0.97 : 0.65],
      });
      if (layer.hidden !== !gpu) layer.hidden = !gpu;
      if (!gpu) return rasterise(ctx, layers, camera, background, devicePixelRatio, cache);
      if (layer.width !== ctx.canvas.width) layer.width = ctx.canvas.width;
      if (layer.height !== ctx.canvas.height) layer.height = ctx.canvas.height;
      gpu.draw(layers, camera, background, devicePixelRatio);
    },
  };
}
