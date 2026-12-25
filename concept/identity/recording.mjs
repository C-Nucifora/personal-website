// LiDAR playback. Clouds stay in laser_link. Recorded map paths use the
// inverse of each frame's mapFromLaser transform before camera projection.
import { decodeFrame } from "./recording/decode.mjs";
import { near, pathTopics, view, mapToSensor, clipPathToSensor, focalLength, project, drawCloud } from "./recording-camera.mjs";

const canvas = document.querySelector(".scan");
const button = document.querySelector(".pause");
const action = button.querySelector(".scan-action");
const size = button.querySelector(".scan-size");
const status = document.querySelector(".scan-status");
const seek = document.querySelector("[data-replay-seek]");
const quality = document.querySelector("[data-replay-quality]");
const time = document.querySelector("[data-replay-time]");
const hero = canvas.closest(".hero");
const carousel = document.querySelector("[data-replay-carousel]");
const portraitPoster = matchMedia("(max-aspect-ratio: 3/4)");
// The transparent canvas leaves the still visible until the first frame draws.
const ctx = canvas.getContext("2d");
const asset = (name) => new URL(`${canvas.dataset.recording ?? "recording"}/${name}`, import.meta.url);
let viewer, decodeGrid;
const metadata = new Map();
const streamCache = new Map();
const stills = new Map();

async function fetchAsset(name, signal) {
  const response = await fetch(asset(name), { signal });
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
  return response;
}

function decodedStream(response, format) {
  // Fetch decodes an HTTP representation. Without that header the static
  // server is serving the compressed file itself.
  if (response.headers.has("Content-Encoding")) return response.body;
  return response.body.pipeThrough(new DecompressionStream(format));
}

async function loadClouds(name, byteLength, { onBytes, signal } = {}) {
  const response = await fetchAsset(name, signal);
  const bytes = new Uint8Array(byteLength);
  const reader = decodedStream(response, "brotli").getReader();
  let offset = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes.set(value, offset);
      offset += value.length;
      onBytes?.(bytes, offset);
    }
  } finally {
    await reader.cancel();
  }
  if (offset !== bytes.length) throw new Error("Incomplete LiDAR recording");
  return bytes;
}

async function loadJSON(name, signal) {
  const key = asset(name).href;
  if (metadata.has(key)) return metadata.get(key);
  const response = await fetchAsset(name, signal);
  const data = name.endsWith(".gz")
    ? await new Response(decodedStream(response, "gzip")).json()
    : await response.json();
  if (viewer && !signal.aborted) metadata.set(key, data);
  return data;
}

function loadCones(manifest, signal) {
  if (!canvas.hasAttribute("data-cone-overlay")) return null;
  if (!manifest.courseLabels) return loadJSON("cones.json.gz", signal);
  return {
    frames: manifest.frames.map(({ mapFromLaserRowMajor }) => ({
      detections: manifest.courseLabels.map(({ color, position }) => ({
        color, position: mapToSensor(position, mapFromLaserRowMajor),
      })),
    })),
  };
}

async function loadRecording(signal) {
  const stream = quality?.value === "stream" && canvas.hasAttribute("data-has-stream");
  const manifest = await loadJSON(stream ? "stream.json.gz" : "manifest.json", signal);
  signal.throwIfAborted();
  const parts = (manifest.chunks ?? [manifest.data]).map((file, index) => ({ file, index }));
  manifest.frames.forEach((frame, index) => {
    const part = parts[frame.chunk ?? 0];
    part.first ??= index;
    part.last = index;
    part.total = frame.byteOffset + frame.byteLength;
  });

  // Start the cloud alongside the overlays, but never draw it without them.
  const first = manifest.frames[pendingFrame ?? 0].chunk ?? 0;
  loadChunk(parts[first], { manifest, parts });
  const [paths, cones, surfaces] = await Promise.all([
    manifest.paths ? loadJSON(manifest.paths.data, signal) : null,
    loadCones(manifest, signal),
    canvas.hasAttribute("data-has-map") ? loadJSON("road.json.gz", signal) : null,
  ]);
  surfaces?.forEach(([road, bases], i) => {
    manifest.frames[i].road = road;
    if (cones) bases?.forEach((z, j) => { cones.frames[i].detections[j].baseZ = z; });
  });
  if (surfaces && cones && canvas.dataset.coneOverlay === "classified")
    viewer.linkMappedCones(manifest.frames, cones.frames);
  return { manifest, paths, cones, parts };
}

let width = 0;
let height = 0;
let focal = 0;
let markerScale = 1;

function screen(point) {
  return viewer ? viewer.project(point) : project(point, width, height, focal);
}

function clipToNear(a, b) {
  const t = (near - a[2]) / (b[2] - a[2]);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, near];
}

function drawPath(poses, transform, color, dash) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8 * markerScale;
  ctx.setLineDash(markerScale === 1 ? dash : dash.map((length) => length * markerScale));
  ctx.beginPath();
  const lines = viewer ? [poses.map(p => mapToSensor(p.position, transform))] : clipPathToSensor(poses, transform);
  for (const polyline of lines) {
    let previous;
    let joined = false;
    for (const sensorPoint of polyline) {
      const point = (viewer?.view ?? view)(...sensorPoint);
      if (previous && (previous[2] >= near || point[2] >= near)) {
        if (previous[2] < near) ctx.moveTo(...screen(clipToNear(previous, point)));
        else if (!joined) ctx.moveTo(...screen(previous));
        ctx.lineTo(...screen(point[2] < near ? clipToNear(point, previous) : point));
        joined = point[2] >= near;
      }
      previous = point;
    }
  }
  ctx.stroke();
  ctx.setLineDash([]);
}

const coneColors = {
  blue: "#3d8bff",
  yellow: "#ffd43b",
  orange: "#ff7a2f",
  unknown: "#c9d6db",
};
const lightConeColors = { blue: "#1b5eb8", yellow: "#ffd43b", orange: "#a34013", unknown: "#47596b" };

function drawHeroCones(detections) {
  const classified = canvas.dataset.coneOverlay === "classified";
  for (const { position, color } of detections) {
    if (classified && color === "unknown") continue;
    const point = view(...position);
    if (point[2] < near) continue;
    const [x, y] = screen(point);
    if (x < 0 || x > width || y < 0 || y > height) continue;
    const radius = Math.max(3 * markerScale, Math.min(9 * markerScale, (0.19 * focal) / point[2]));
    ctx.fillStyle = (lightTheme ? lightConeColors : coneColors)[color];
    ctx.beginPath();
    ctx.moveTo(x, y - radius);
    ctx.lineTo(x + radius * 0.7, y + radius * 0.5);
    ctx.lineTo(x - radius * 0.7, y + radius * 0.5);
    ctx.closePath();
    ctx.fill();
    if (lightTheme && color === "yellow") {
      ctx.strokeStyle = "#57460e";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
}

let recording, displayed;
let loading = false;
let loadFailed = false;
let frameIndex = 0;
let points;
let still;
let selection = new AbortController();
let playback = new AbortController();
let lightTheme = false;
let playing = false;
let visible = true;
let nextFrame = 0;
let fraction = 0;
let animation = 0;
let cameraPaint = 0;
let seekAnimation = 0;
let pendingFrame;
let currentChunk;
let retryFrame;
const chunks = new Map();

function setButtonBusy(busy) {
  if (busy) button.setAttribute("aria-disabled", "true");
  else button.removeAttribute("aria-disabled");
}

function reportProgress(chunk) {
  const prefix = "Buffering recording…";
  const step = Math.min(80, Math.floor((chunk.offset / chunk.total) * 5) * 20);
  const text = step ? `${prefix} ${step}%` : prefix;
  if (status.textContent !== text) status.textContent = text;
}

function loadChunk(part, source) {
  if (chunks.has(part.index)) return chunks.get(part.index);
  const { frames, gridSpacing } = source.manifest;
  const controller = new AbortController();
  // next is the index of the first frame we cannot display yet.
  const chunk = { ...part, source, controller, offset: 0, next: part.first, started: performance.now() };
  chunks.set(part.index, chunk);
  if (gridSpacing && streamCache.has(part.file)) {
    chunk.bytes = streamCache.get(part.file);
    chunk.complete = true;
    chunk.next = part.last + 1;
    return chunk;
  }
  loadClouds(part.file, part.total, {
    signal: controller.signal,
    onBytes(bytes, offset) {
      chunk.bytes = bytes;
      chunk.offset = offset;
      // Leave the last frame for the length check at the end of the stream.
      const previous = chunk.next;
      while (chunk.next < part.last) {
        const frame = frames[chunk.next];
        if (frame.byteOffset + frame.byteLength > offset) break;
        chunk.next++;
      }
      if (previous !== chunk.next) chunkUpdated(chunk);
    },
  }).then((bytes) => {
    if (controller.signal.aborted) return;
    chunk.bytes = bytes;
    chunk.next = part.last + 1;
    chunk.complete = true;
    if (gridSpacing) streamCache.set(part.file, bytes);
    chunkUpdated(chunk);
  }).catch((error) => {
    if (controller.signal.aborted) return;
    chunk.error = error;
    chunkUpdated(chunk);
  });
  return chunk;
}

function discardOtherChunks(index) {
  const advancing = playing && (currentChunk == null || index === currentChunk + 1);
  for (const [number, chunk] of chunks) {
    if (number === index || (advancing && number > index)) continue;
    chunk.controller.abort();
    chunks.delete(number);
  }
}

function preloadNext(chunk) {
  if (!playing || !visible || document.hidden || !chunk) return;
  const { parts, manifest } = chunk.source;
  let index = chunk.index + 1;
  if (manifest.gridSpacing) {
    // Start the following second when this one has delivered a complete
    // scan. This can overlap both network latency and loading the overlays.
    if (chunk.next === chunk.first) return;
    while (parts[index] && streamCache.has(parts[index].file)) index++;
  } else if (!chunk.complete) return;
  if (parts[index]) loadChunk(parts[index], chunk.source);
}

function selectChunk(index) {
  if (currentChunk === index) return chunks.get(index);
  discardOtherChunks(index);
  // Retry a failed speculative request when the visitor actually needs it.
  if (currentChunk != null && chunks.get(index)?.error) chunks.delete(index);
  currentChunk = index;
  return loadChunk(recording.parts[index], recording);
}

// Frame sizes vary along the course. Use the slower estimate and allow one
// scan for delivery jitter. Paused seeks only need the requested frame.
function bufferedForPlayback(chunk, index) {
  if (chunk.complete) return true;
  if (chunk.next <= index + 1 || !chunk.offset) return false;
  const frames = recording.manifest.frames;
  const duration = (frames[chunk.last].timeSeconds - frames[index + 1].timeSeconds) * 1000;
  const elapsed = performance.now() - chunk.started;
  const byBytes = elapsed * (chunk.total - chunk.offset) / chunk.offset;
  const byFrames = elapsed * (chunk.last + 1 - chunk.next) / (chunk.next - chunk.first);
  return Math.max(byBytes, byFrames) <= duration;
}

function chunkUpdated(chunk) {
  if (chunk.controller.signal.aborted) return;
  if (!chunk.error && chunk.source.manifest.gridSpacing) preloadNext(chunk);
  if (chunk.index !== currentChunk) return;
  if (chunk.error) {
    failRecording(chunk.error, pendingFrame ?? frameIndex);
    return;
  }
  if (!chunk.source.manifest.gridSpacing) preloadNext(chunk);
  if (pendingFrame != null) {
    if (pendingFrame >= chunk.next) {
      reportProgress(chunk);
      return;
    }
    if (displayed !== recording || pendingFrame !== frameIndex) showFrame(pendingFrame);
    if (playing && !bufferedForPlayback(chunk, pendingFrame)) {
      reportProgress(chunk);
      return;
    }
    pendingFrame = undefined;
    status.textContent = "";
    resume();
  }
}

// While playing, the playback clock also paints camera changes. When
// paused, several pointer or wheel events can share one browser frame.
function requestDraw() {
  if (animation || cameraPaint) return;
  cameraPaint = requestAnimationFrame(() => {
    cameraPaint = 0;
    if (!animation) draw();
  });
}

function draw() {
  const cloud = points ?? still?.points;
  if (!cloud || !width || !height) return;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  // Keep showing the last complete scan while a different quality loads.
  const frame = points ? displayed.manifest.frames[frameIndex] : null;
  const transform = frame ? frame.mapFromLaserRowMajor : still.transform;
  if (viewer) {
    const next = frame && displayed.manifest.frames[frameIndex + 1];
    focal = viewer.render(cloud, transform, width, height, lightTheme, (frame ?? still).road, next, fraction);
  } else {
    ctx.fillStyle = lightTheme ? "#e5edf1" : "#0b1f2a";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = lightTheme ? "#185747" : "#92d3c7";
    ctx.globalAlpha = 0.48;
    drawCloud(ctx, cloud, width, height, focal, markerScale);
    ctx.globalAlpha = 1;
  }
  if (transform) {
    for (const [topic, color, dash] of pathTopics) {
      const poses = frame
        ? displayed.paths?.[topic]?.[frame.pathEvents?.[topic]?.index]?.poses
        : still.paths[topic];
      if (poses) {
        const stroke = lightTheme ? (dash.length ? "#183452" : "#2b716f") : color;
        drawPath(poses, transform, stroke, dash);
      }
    }
  }
  const detections = frame ? displayed.cones?.frames[frameIndex]?.detections : still.cones;
  if (detections) {
    if (viewer) viewer.cones(detections, lightTheme, fraction);
    else drawHeroCones(detections);
  }
  viewer?.car(lightTheme);
}

function replayClock(seconds) {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

function updatePosition(index = frameIndex) {
  if (!seek) return;
  const seconds = Number(canvas.dataset.duration);
  const estimate = seconds * index / Math.max(1, Number(seek.max));
  const elapsed = (recording?.manifest.frames[index]?.timeSeconds ?? estimate).toFixed(1);
  const duration = seconds.toFixed(1);
  seek.value = String(index);
  seek.setAttribute("aria-valuetext", `${elapsed} of ${duration} seconds`);
  time.textContent = duration >= 60
    ? `${replayClock(elapsed)} / ${replayClock(duration)}`
    : `${elapsed} / ${duration} s`;
}

function prepareControls(source) {
  canvas.dataset.duration = source.dataset.duration;
  canvas.toggleAttribute("data-has-stream", source.hasAttribute("data-has-stream"));
  quality.closest("label").hidden = !source.hasAttribute("data-has-stream");
  seek.max = String(Number(source.dataset.frames) - 1);
  seek.closest("label").hidden = false;
  updatePosition(0);
}

function showFrame(index, progress = 0) {
  const frame = recording.manifest.frames[index];
  const chunk = chunks.get(frame.chunk ?? 0);
  if (index >= chunk.next) return false;
  const firstDraw = !points;
  frameIndex = index;
  fraction = progress;
  displayed = recording;
  const { gridSpacing } = recording.manifest;
  points = gridSpacing
    ? decodeGrid(chunk.bytes.buffer, frame.byteOffset, frame.pointCount, gridSpacing)
    : decodeFrame(chunk.bytes, frame);
  still = undefined;
  if (firstDraw) resize(true);
  else draw();
  updatePosition();
  return true;
}

function waitForFrame(index) {
  cancelAnimationFrame(seekAnimation);
  seekAnimation = 0;
  pendingFrame = index;
  chunkUpdated(selectChunk(recording.manifest.frames[index].chunk ?? 0));
}

function resize(force = false) {
  if (!points && !still) return;
  const nextWidth = canvas.clientWidth;
  const nextHeight = canvas.clientHeight;
  const w = Math.round(nextWidth * devicePixelRatio);
  const h = Math.round(nextHeight * devicePixelRatio);
  if (!force && width === nextWidth && height === nextHeight && canvas.width === w && canvas.height === h) return;
  width = nextWidth;
  height = nextHeight;
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  focal = focalLength(width, height);
  // The portrait still was captured at 844 CSS pixels tall. Match its enlarged markers.
  markerScale = portraitPoster.matches && hero?.querySelector(".scan-portrait")
    ? Math.max(1, height / 844)
    : 1;
  draw();
}

function setAction(label) {
  action.textContent = label;
  button.toggleAttribute("data-playing", playing);
  if (size) size.hidden = label !== "Play" && label !== "Retry";
}

function stop(label) {
  playing = false;
  if (pendingFrame != null) status.textContent = "";
  pendingFrame = undefined;
  setAction(label);
  cancelAnimationFrame(animation);
  animation = 0;
}

function frameDuration(index) {
  const { frames, durationSeconds } = recording.manifest;
  return ((frames[index + 1]?.timeSeconds ?? durationSeconds) - frames[index].timeSeconds) * 1000;
}

function progress(now, duration) {
  return duration > 0 ? Math.min(1, Math.max(0, 1 - (nextFrame - now) / duration)) : 0;
}

function tick(now) {
  animation = 0;
  if (!playing || !visible || document.hidden) return;
  if (now >= nextFrame) {
    const frames = recording.manifest.frames;
    if (frameIndex === frames.length - 1) {
      stop("Replay");
      return;
    }
    const index = frameIndex + 1;
    const next = frames[index].chunk ?? 0;
    const changed = next !== currentChunk;
    const chunk = selectChunk(next);
    if (chunk.error || chunk.next <= index || (changed && !recording.manifest.gridSpacing &&
        !bufferedForPlayback(chunk, index))) {
      waitForFrame(index);
      return;
    }
    if (changed) preloadNext(chunk);
    // Keep the same clock across file boundaries when the next scan is
    // ready. Restarting it every second would accumulate a frame of drift.
    const duration = frameDuration(index);
    nextFrame += duration;
    showFrame(index, progress(now, duration));
  } else if (viewer) {
    fraction = progress(now, frameDuration(frameIndex));
    draw();
  }
  animation = requestAnimationFrame(tick);
}

function resume() {
  if (!playing || !recording || !visible || document.hidden || animation || pendingFrame != null) return;
  preloadNext(chunks.get(currentChunk));
  nextFrame = performance.now() + (1 - fraction) * frameDuration(frameIndex);
  animation = requestAnimationFrame(tick);
}

function failRecording(error, index) {
  console.warn("LiDAR playback:", error);
  stop("Retry");
  loadFailed = true;
  loading = false;
  retryFrame = index;
  if (currentChunk != null) chunks.delete(currentChunk);
  else discardOtherChunks();
  currentChunk = undefined;
  setButtonBusy(false);
  status.textContent = points
    ? "This part of the recording couldn’t load. Try again."
    : "Recording couldn’t load. Try again.";
}

async function requestRecording(index) {
  pendingFrame = index;
  retryFrame = undefined;
  if (loading) return;
  loadFailed = false;
  if (!recording) {
    loading = true;
    status.textContent = "Loading recording…";
    if (hero) setButtonBusy(true);
    const { signal } = playback;
    try {
      const clip = await loadRecording(signal);
      if (signal.aborted) return;
      recording = clip;
    } catch (error) {
      if (!signal.aborted) failRecording(error, pendingFrame);
      return;
    }
    loading = false;
  }

  setButtonBusy(false);
  if (pendingFrame != null) waitForFrame(pendingFrame);
}

function releaseRecording() {
  playback.abort();
  playback = new AbortController();
  cancelAnimationFrame(seekAnimation);
  cancelAnimationFrame(animation);
  animation = seekAnimation = 0;
  discardOtherChunks();
  currentChunk = recording = retryFrame = pendingFrame = undefined;
  loading = loadFailed = false;
  status.textContent = "";
  setButtonBusy(false);
}

function clearScan() {
  points = displayed = undefined;
  fraction = 0;
  ctx.resetTransform();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function cancelHeroRecording() {
  if (!hero || (!loading && (!recording || chunks.get(0)?.complete))) return;
  stop("Play");
  releaseRecording();
  frameIndex = 0;
  // Reveal the opening poster if a partial download already drew a frame.
  clearScan();
}

button.addEventListener("click", () => {
  if (button.getAttribute("aria-disabled") === "true") return;
  if (playing) {
    playing = false;
    cancelAnimationFrame(animation);
    animation = 0;
    setAction("Resume");
    if (pendingFrame != null && recording) waitForFrame(pendingFrame);
    return;
  }
  const beginning = !points || frameIndex === displayed.manifest.frames.length - 1;
  const requested = seekAnimation ? seek.valueAsNumber : pendingFrame;
  playing = true;
  setAction("Pause");
  requestRecording(retryFrame ?? requested ?? (beginning ? 0 : frameIndex));
});

seek?.addEventListener("input", () => {
  const index = seek.valueAsNumber;
  retryFrame = undefined;
  loadFailed = false;
  stop(index === Number(seek.max) ? "Replay" : "Resume");
  updatePosition(index);
  // A drag may cross several files between paints. Only fetch the final target.
  if (!seekAnimation) seekAnimation = requestAnimationFrame(() => {
    seekAnimation = 0;
    requestRecording(seek.valueAsNumber);
  });
});

quality?.addEventListener("change", () => {
  if (!points && !loading && !recording && !loadFailed && !seekAnimation) return;
  const index = retryFrame ?? pendingFrame ?? seek.valueAsNumber;
  releaseRecording();
  if (!playing) setAction(index === Number(seek.max) ? "Replay" : "Resume");
  requestRecording(index);
});

const fullscreen = document.querySelector("[data-replay-fullscreen]");
if (fullscreen && document.fullscreenEnabled) {
  const replay = fullscreen.closest(".replay");
  fullscreen.hidden = false;
  fullscreen.addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await replay.requestFullscreen();
    } catch {
      status.textContent = "Fullscreen is unavailable.";
    }
  });
  document.addEventListener("fullscreenchange", () => {
    fullscreen.title = document.fullscreenElement ? "Exit fullscreen" : "Fullscreen";
    fullscreen.setAttribute("aria-label", fullscreen.title);
  });
}

function syncVisibility() {
  if (visible && !document.hidden) resume();
  else {
    // A tab switch pauses explicit playback. Leaving the hero still cancels a partial transfer.
    if (!visible) cancelHeroRecording();
    cancelAnimationFrame(animation);
    animation = 0;
  }
}
new ResizeObserver(() => resize()).observe(canvas);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  syncVisibility();
}).observe(canvas);
document.addEventListener("visibilitychange", syncVisibility);

async function loadStill(pointCount, signal) {
  const stage = canvas.closest(".replay-stage");
  const key = canvas.dataset.recording;
  if (stills.has(key)) {
    stage.removeAttribute("aria-busy");
    still = stills.get(key);
    resize(true);
    return;
  }
  stage.setAttribute("aria-busy", "true");
  try {
    const [bytes, overlay] = await Promise.all([
      loadClouds("still.bin.br", pointCount * 12, { signal }),
      fetchAsset("still.json", signal).then((response) => response.json()),
    ]);
    if (signal.aborted || points) return;
    still = { ...overlay, points: decodeFrame(bytes, { pointCount, byteOffset: 0 }) };
    stills.set(key, still);
    resize(true);
  } catch (error) {
    if (signal.aborted) return;
    console.warn("LiDAR still:", error);
    if (!loading && !recording && !loadFailed) status.textContent = "Preview unavailable. Press Play to try the recording.";
  } finally {
    if (!signal.aborted) stage.removeAttribute("aria-busy");
  }
}

window.watchSiteTheme((theme) => {
  lightTheme = theme === "light";
  draw();
});

if (seek) {
  const [{ createReplayView }, grid] = await Promise.all([import("./replay-view.mjs"), import("./replay-map.mjs")]);
  decodeGrid = grid.decodeGrid;
  viewer = createReplayView(ctx, requestDraw, async signal => {
    const response = await fetchAsset("map.bin.br", signal);
    return new Response(decodedStream(response, "brotli")).arrayBuffer();
  }, async () => {
    const response = await fetch(new URL("recording/a48-exterior.bin.br", import.meta.url));
    if (!response.ok) throw new Error("Car unavailable");
    return new Response(decodedStream(response, "brotli")).arrayBuffer();
  });
  canvas.closest(".replay-stage").hidden = false;
  if (!carousel) {
    prepareControls(canvas);
    viewer.reset();
    loadStill(Number(canvas.dataset.pointCount), selection.signal);
  }
}

hero?.querySelector(".skip-replay").addEventListener("click", (event) => {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  cancelHeroRecording();
  if (playing) stop("Resume");
});

if (carousel) {
  const slides = [...carousel.querySelectorAll("[data-replay-card]")];
  const choices = [...carousel.querySelectorAll("[data-replay-index]")];
  let active;

  function select(index) {
    if (index === active) return;
    active = index;
    selection.abort();
    selection = new AbortController();
    const { signal } = selection;
    stop("Play");
    releaseRecording();
    streamCache.clear();
    clearScan();
    still = undefined;
    frameIndex = 0;

    const slide = slides[index];
    slides.forEach((item) => { item.hidden = item !== slide; });
    choices.forEach((choice, position) => choice.setAttribute("aria-pressed", String(position === index)));
    canvas.dataset.recording = slide.dataset.recording;
    canvas.toggleAttribute("data-has-map", slide.hasAttribute("data-has-map"));
    prepareControls(slide);
    viewer.reset();
    if (slide.hasAttribute("data-cone-overlay")) canvas.dataset.coneOverlay = slide.dataset.coneOverlay;
    else delete canvas.dataset.coneOverlay;
    const title = slide.querySelector("[data-replay-title]").textContent;
    canvas.closest(".replay").setAttribute("aria-label", `${title} playback`);
    loadStill(Number(slide.dataset.pointCount), signal);
  }

  const step = (offset, from = active) => select((from + offset + slides.length) % slides.length);
  if (slides.length > 1) {
    const arrows = carousel.querySelector("[data-replay-arrows]");
    const tabs = carousel.querySelector("[data-replay-tabs]");
    arrows.hidden = tabs.hidden = false;
    arrows.querySelectorAll("button").forEach((control) =>
      control.addEventListener("click", () => step(Number(control.dataset.replayStep))));
    choices.forEach((choice, index) => choice.addEventListener("click", () => select(index)));
    carousel.addEventListener("keydown", (event) => {
      const inTabs = event.target.closest("[data-replay-tabs]");
      const inArrows = event.target.closest("[data-replay-arrows]");
      if (!inTabs && !inArrows) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        const start = inTabs ? choices.indexOf(event.target.closest("button")) : active;
        step(event.key === "ArrowRight" ? 1 : -1, start);
        if (inTabs) choices[active].focus();
      } else if (inTabs && (event.key === "Home" || event.key === "End")) {
        event.preventDefault();
        select(event.key === "Home" ? 0 : slides.length - 1);
        choices[active].focus();
      }
    });
    let touchStart;
    const stage = canvas.closest(".replay-stage");
    stage.addEventListener("touchstart", ({ touches, target }) => {
      touchStart = !viewer.exploring && target === canvas && touches.length === 1 ? touches[0] : undefined;
    }, { passive: true });
    stage.addEventListener("touchend", ({ changedTouches }) => {
      if (!touchStart) return;
      const dx = changedTouches[0].clientX - touchStart.clientX;
      const dy = changedTouches[0].clientY - touchStart.clientY;
      touchStart = undefined;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
    }, { passive: true });
    stage.addEventListener("touchcancel", () => { touchStart = undefined; });
  }

  const requested = new URLSearchParams(location.search).get("run");
  select(Math.max(0, slides.findIndex(slide => slide.dataset.replayCard === requested)));
}

button.hidden = false;
