// LiDAR playback. Clouds stay in laser_link. Recorded map paths use the
// inverse of each frame's mapFromLaser transform before camera projection.
import { decodeFrame } from "./recording/decode.mjs";
import { near, pathTopics, view, clipPathToSensor, focalLength, project, drawCloud } from "./recording-camera.mjs";

const canvas = document.querySelector(".scan");
const button = document.querySelector(".pause");
const playLabel = button.textContent;
const loadLabel = playLabel.replace("Play", "Load");
const status = document.querySelector(".scan-status");
const seek = document.querySelector("[data-replay-seek]");
const time = document.querySelector("[data-replay-time]");
const scrollStory = document.querySelector(".scan-story");
const scrollHint = document.querySelector(".scan-scroll-hint");
const carousel = document.querySelector("[data-replay-carousel]");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const shortViewport = matchMedia("(max-height: 350px)");
const portraitPoster = matchMedia("(max-aspect-ratio: 3/4)");
const scrollEnabled = () => scrollStory && !reducedMotion.matches && !shortViewport.matches;
// The transparent canvas leaves the still visible until the first frame draws.
const ctx = canvas.getContext("2d");
const asset = (name) => new URL(`${canvas.dataset.recording ?? "recording"}/${name}`, import.meta.url);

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

async function loadGzipJSON(name, signal) {
  const response = await fetchAsset(name, signal);
  return new Response(decodedStream(response, "gzip")).json();
}

async function loadRecording(signal) {
  const manifest = await (await fetchAsset("manifest.json", signal)).json();
  const parts = (manifest.chunks ?? [manifest.data]).map((file, index) => ({ file, index }));
  manifest.frames.forEach((frame, index) => {
    const part = parts[frame.chunk ?? 0];
    part.first ??= index;
    part.last = index;
    part.total = frame.byteOffset + frame.byteLength;
  });

  // Start the cloud alongside the overlays, but never draw it without them.
  signal.throwIfAborted();
  loadChunk(parts[0], manifest.frames);
  const [paths, cones] = await Promise.all([
    manifest.paths ? loadGzipJSON(manifest.paths.data, signal) : null,
    canvas.hasAttribute("data-cone-overlay") ? loadGzipJSON("cones.json.gz", signal) : null,
  ]);
  return { manifest, paths, cones, parts };
}

let width = 0;
let height = 0;
let focal = 0;
let markerScale = 1;

function screen(point) {
  return project(point, width, height, focal);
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
  for (const polyline of clipPathToSensor(poses, transform)) {
    let previous;
    let joined = false;
    for (const sensorPoint of polyline) {
      const point = view(...sensorPoint);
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

function drawCones(detections) {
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

let recording;
let loading = false;
let loadFailed = false;
let frameIndex = 0;
let points;
let still;
let selection = new AbortController();
let lightTheme = false;
let playing = false;
let visible = true;
let nextFrame = 0;
let animation = 0;
let seekAnimation = 0;
let scrubbing = false;
let pendingFrame;
let currentChunk;
let retryFrame;
const chunks = new Map();

function setButtonBusy(busy) {
  if (busy) button.setAttribute("aria-disabled", "true");
  else button.removeAttribute("aria-disabled");
}

function reportProgress(chunk) {
  const prefix = scrubbing ? "Loading recording…" : "Buffering recording…";
  const step = Math.min(80, Math.floor((chunk.offset / chunk.total) * 5) * 20);
  const text = step ? `${prefix} ${step}%` : prefix;
  if (status.textContent !== text) status.textContent = text;
}

function loadChunk(part, frames) {
  if (chunks.has(part.index)) return chunks.get(part.index);
  const controller = new AbortController();
  // next is the index of the first frame we cannot display yet.
  const chunk = { ...part, controller, offset: 0, next: part.first, started: performance.now() };
  chunks.set(part.index, chunk);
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
    chunk.bytes = bytes;
    chunk.next = part.last + 1;
    chunk.complete = true;
    chunkUpdated(chunk);
  }).catch((error) => {
    if (controller.signal.aborted) return;
    chunk.error = error;
    chunkUpdated(chunk);
  });
  return chunk;
}

function discardOtherChunks(index) {
  for (const [number, chunk] of chunks) {
    if (index != null && (number === index || number === index + 1)) continue;
    chunk.controller.abort();
    chunks.delete(number);
  }
}

function preloadNext(chunk) {
  const next = recording.parts[chunk.index + 1];
  if (next && chunk.complete) loadChunk(next, recording.manifest.frames);
}

function selectChunk(index) {
  if (currentChunk === index) return chunks.get(index);
  discardOtherChunks(index);
  // Retry a failed speculative request when the visitor actually needs it.
  if (currentChunk != null && chunks.get(index)?.error) chunks.delete(index);
  currentChunk = index;
  return loadChunk(recording.parts[index], recording.manifest.frames);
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
  if (chunk.controller.signal.aborted || chunk.index !== currentChunk) return;
  if (chunk.error) {
    failRecording(chunk.error, pendingFrame ?? frameIndex);
    return;
  }
  preloadNext(chunk);
  if (scrubbing) {
    if (chunk.next > 0) {
      if (button.getAttribute("aria-disabled") === "true") {
        setButtonBusy(false);
        button.textContent = "Play recording";
      }
      queueScrollFrame();
    }
    if (chunk.complete) status.textContent = scrollEnabled() ? "Recording loaded." : "";
    else reportProgress(chunk);
  } else if (pendingFrame != null) {
    if (pendingFrame >= chunk.next) {
      reportProgress(chunk);
      return;
    }
    if (!points || pendingFrame !== frameIndex) showFrame(pendingFrame);
    if (playing && !bufferedForPlayback(chunk, pendingFrame)) {
      reportProgress(chunk);
      return;
    }
    pendingFrame = undefined;
    status.textContent = "";
    resume();
  }
}

function draw() {
  const cloud = points ?? still?.points;
  if (!cloud || !width || !height) return;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  ctx.fillStyle = lightTheme ? "#e5edf1" : "#0b1f2a";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = lightTheme ? "#185747" : "#92d3c7";
  ctx.globalAlpha = 0.48;
  drawCloud(ctx, cloud, width, height, focal, markerScale);
  ctx.globalAlpha = 1;
  const frame = points ? recording.manifest.frames[frameIndex] : null;
  const transform = frame ? frame.mapFromLaserRowMajor : still.transform;
  if (transform) {
    for (const [topic, color, dash] of pathTopics) {
      const poses = frame
        ? recording.paths?.[topic]?.[frame.pathEvents?.[topic]?.index]?.poses
        : still.paths[topic];
      if (poses) {
        const stroke = lightTheme ? (dash.length ? "#183452" : "#2b716f") : color;
        drawPath(poses, transform, stroke, dash);
      }
    }
  }
  const detections = frame ? recording.cones?.frames[frameIndex]?.detections : still.cones;
  if (detections) drawCones(detections);
}

function replayClock(seconds) {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

function updatePosition(index = frameIndex) {
  if (!seek) return;
  const elapsed = recording.manifest.frames[index].timeSeconds.toFixed(1);
  const duration = recording.manifest.durationSeconds.toFixed(1);
  seek.value = String(index);
  seek.setAttribute("aria-valuetext", `${elapsed} of ${duration} seconds`);
  time.textContent = duration >= 60
    ? `${replayClock(elapsed)} / ${replayClock(duration)}`
    : `${elapsed} / ${duration} s`;
}

function showFrame(index) {
  const frame = recording.manifest.frames[index];
  const chunk = chunks.get(frame.chunk ?? 0);
  if (index >= chunk.next) return false;
  const firstDraw = !points;
  frameIndex = index;
  points = decodeFrame(chunk.bytes, frame);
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
  markerScale = portraitPoster.matches && canvas.classList.contains("scan-recorded-portrait")
    ? Math.max(1, height / 844)
    : 1;
  draw();
}

function stop(label) {
  playing = false;
  if (pendingFrame != null) status.textContent = "";
  pendingFrame = undefined;
  button.textContent = label;
  cancelAnimationFrame(animation);
  animation = 0;
}

function tick(now) {
  animation = 0;
  if (!playing || !visible || document.hidden) return;
  if (now >= nextFrame) {
    const frames = recording.manifest.frames;
    if (frameIndex === frames.length - 1) {
      stop("Replay recording");
      return;
    }
    const next = frames[frameIndex + 1].chunk ?? 0;
    if (next !== currentChunk || !showFrame(frameIndex + 1)) {
      waitForFrame(frameIndex + 1);
      return;
    }
    const following = frames[frameIndex + 1]?.timeSeconds ?? recording.manifest.durationSeconds;
    nextFrame += (following - frames[frameIndex].timeSeconds) * 1000;
  }
  animation = requestAnimationFrame(tick);
}

function resume() {
  if (!playing || !visible || document.hidden || animation || pendingFrame != null) return;
  const frames = recording.manifest.frames;
  const following = frames[frameIndex + 1]?.timeSeconds ?? recording.manifest.durationSeconds;
  nextFrame = performance.now() + (following - frames[frameIndex].timeSeconds) * 1000;
  animation = requestAnimationFrame(tick);
}

function failRecording(error, index) {
  console.warn("LiDAR playback:", error);
  stop("Retry recording");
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

async function requestRecording(scroll = false) {
  if (loading) return;
  loadFailed = false;
  scrubbing = scroll;
  if (!recording) {
    loading = true;
    status.textContent = "Loading recording…";
    setButtonBusy(true);
    const { signal } = selection;
    try {
      const clip = await loadRecording(signal);
      if (signal.aborted) return;
      recording = clip;
    } catch (error) {
      if (!signal.aborted) failRecording(error);
      return;
    }
    loading = false;
    if (seek) {
      seek.max = String(recording.manifest.frames.length - 1);
      updatePosition();
      seek.closest("label").hidden = false;
    }
  }

  if (scroll) {
    retryFrame = undefined;
    setButtonBusy(true);
    chunkUpdated(selectChunk(0));
    return;
  }
  setButtonBusy(false);
  const beginning = !points || frameIndex === recording.manifest.frames.length - 1;
  const requested = seekAnimation ? seek.valueAsNumber : pendingFrame;
  const index = retryFrame ?? requested ?? (beginning ? 0 : frameIndex);
  retryFrame = undefined;
  playing = true;
  button.textContent = "Pause recording";
  waitForFrame(index);
}

let scrollFrame = 0;
let lastScrollY = scrollY;
let scrollInput = false;

function clearScan() {
  points = undefined;
  ctx.resetTransform();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function cancelHeroRecording() {
  if (!scrollStory || (!loading && (!recording || chunks.get(0)?.complete))) return;
  selection.abort();
  selection = new AbortController();
  discardOtherChunks();
  currentChunk = recording = retryFrame = undefined;
  loading = scrubbing = loadFailed = false;
  stop(scrollEnabled() ? loadLabel : playLabel);
  frameIndex = 0;
  // Reveal the opening poster if a partial download already drew a frame.
  clearScan();
  status.textContent = "";
  setButtonBusy(false);
}

function queueScrollFrame() {
  if (scrollEnabled() && !scrollFrame) {
    scrollFrame = requestAnimationFrame(drawScrollFrame);
  }
}

function drawScrollFrame() {
  scrollFrame = 0;
  if (!scrollEnabled()) return;
  const rect = scrollStory.getBoundingClientRect();
  const heroHeight = scrollStory.firstElementChild.offsetHeight;
  const moved = scrollY !== lastScrollY;
  const scrolledDown = scrollInput && scrollY > lastScrollY;
  if (moved) scrollInput = false;
  lastScrollY = scrollY;
  if (rect.bottom <= 0 || rect.top > 0) return;
  if (moved && !scrubbing && recording && !loadFailed) {
    stop("Play recording");
    scrubbing = true;
  }
  // Scroll events also fire for fragment links and automatic scroll restoration.
  if (scrolledDown && rect.top < 0 && rect.bottom >= heroHeight &&
      !document.hidden && !recording && !loading && !loadFailed) {
    requestRecording(true);
  }
  const chunk = chunks.get(0);
  if (!scrubbing || !recording || !chunk) return;

  const travel = rect.height - heroHeight;
  if (travel <= 0) return;
  const progress = Math.max(0, Math.min(1, -rect.top / travel));
  const frames = recording.manifest.frames;
  const timestamp = progress * frames.at(-1).timeSeconds;

  // Select the latest frame at the scroll position that has arrived in full.
  let low = 0;
  let high = chunk.next;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (frames[mid].timeSeconds <= timestamp) low = mid + 1;
    else high = mid;
  }
  const index = low - 1;
  if (index >= 0 && (!points || index !== frameIndex)) showFrame(index);
}

function updateScrollMode() {
  if (!scrollStory) return;
  const enabled = scrollEnabled();
  lastScrollY = scrollY;
  scrollInput = false;
  scrollStory.toggleAttribute("data-scroll-ready", enabled);
  if (scrollHint) scrollHint.hidden = !enabled;
  button.hidden = false;
  if (!recording && !loading && !loadFailed)
    button.textContent = enabled ? loadLabel : playLabel;
  if (enabled) {
    if (playing) stop("Resume recording");
    if (recording && !loadFailed) scrubbing = true;
    queueScrollFrame();
  }
}

button.addEventListener("click", () => {
  if (button.getAttribute("aria-disabled") === "true") return;
  if (playing) {
    stop("Resume recording");
    return;
  }
  requestRecording(scrollEnabled() && (!recording || (loadFailed && scrubbing)));
});

seek?.addEventListener("input", () => {
  const index = seek.valueAsNumber;
  retryFrame = undefined;
  loadFailed = false;
  stop(index === recording.manifest.frames.length - 1 ? "Replay recording" : "Resume recording");
  updatePosition(index);
  // A drag may cross several files between paints. Only fetch the final target.
  if (!seekAnimation) seekAnimation = requestAnimationFrame(() => waitForFrame(seek.valueAsNumber));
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
    fullscreen.textContent = document.fullscreenElement ? "Exit fullscreen" : "Fullscreen";
  });
}

function syncVisibility() {
  if (visible && !document.hidden) resume();
  else {
    // A tab switch pauses explicit playback. Leaving the hero still cancels a partial transfer.
    if (!visible || loading || scrubbing) cancelHeroRecording();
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
button.hidden = false;

async function loadStill(pointCount, signal) {
  try {
    const [bytes, overlay] = await Promise.all([
      loadClouds("still.bin.br", pointCount * 12, { signal }),
      fetchAsset("still.json", signal).then((response) => response.json()),
    ]);
    if (signal.aborted || points) return;
    still = { ...overlay, points: decodeFrame(bytes, { pointCount, byteOffset: 0 }) };
    resize(true);
  } catch (error) {
    if (signal.aborted) return;
    console.warn("LiDAR still:", error);
    if (!loading && !recording && !loadFailed) status.textContent = "Preview unavailable. Press Play to try the recording.";
  }
}

if (seek) {
  canvas.closest(".replay-stage").hidden = false;
  const systemTheme = matchMedia("(prefers-color-scheme: light)");
  const root = document.documentElement;
  function updateTheme() {
    const light = root.dataset.theme ? root.dataset.theme === "light" : systemTheme.matches;
    if (light === lightTheme) return;
    lightTheme = light;
    draw();
  }
  new MutationObserver(updateTheme).observe(root, { attributeFilter: ["data-theme"] });
  systemTheme.addEventListener("change", updateTheme);
  updateTheme();
  if (!carousel) loadStill(Number(canvas.dataset.pointCount), selection.signal);
}

if (scrollStory) {
  const noteScrollInput = () => {
    if (scrollEnabled() && scrollStory.getBoundingClientRect().bottom > 0)
      scrollInput = true;
  };
  window.addEventListener("wheel", (event) => {
    if (event.deltaY > 0 && !event.ctrlKey && !event.metaKey) noteScrollInput();
  }, { passive: true });
  window.addEventListener("touchmove", (event) => {
    if (event.touches.length === 1) noteScrollInput();
  }, { passive: true });
  window.addEventListener("keydown", (event) => {
    if (!event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.altKey &&
        ["ArrowDown", "PageDown", " "].includes(event.key) &&
        !event.target.closest("input, select, textarea, [contenteditable]") &&
        !(event.key === " " && event.target.closest("button"))) {
      lastScrollY = scrollY;
      noteScrollInput();
    }
  });
  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[href]");
    if (!link) return;
    scrollInput = false;
    if (!link.matches(".skip-replay") || event.defaultPrevented ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    cancelHeroRecording();
    if (playing) stop("Resume recording");
  });
  window.addEventListener("hashchange", () => { scrollInput = false; });
  window.addEventListener("scroll", queueScrollFrame, { passive: true });
  window.addEventListener("resize", queueScrollFrame);
  reducedMotion.addEventListener("change", updateScrollMode);
  shortViewport.addEventListener("change", updateScrollMode);
  updateScrollMode();
}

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
    stop("Play recording");
    cancelAnimationFrame(seekAnimation);
    seekAnimation = 0;
    discardOtherChunks();
    recording = undefined;
    loading = false;
    loadFailed = false;
    clearScan();
    still = undefined;
    currentChunk = undefined;
    retryFrame = undefined;
    frameIndex = 0;
    setButtonBusy(false);
    seek.closest("label").hidden = true;
    status.textContent = "";

    const slide = slides[index];
    slides.forEach((item) => { item.hidden = item !== slide; });
    choices.forEach((choice, position) => choice.setAttribute("aria-pressed", String(position === index)));
    canvas.dataset.recording = slide.dataset.recording;
    if (slide.hasAttribute("data-cone-overlay")) canvas.dataset.coneOverlay = slide.dataset.coneOverlay;
    else delete canvas.dataset.coneOverlay;
    canvas.closest(".replay").setAttribute("aria-label", `${slide.querySelector("h3").textContent} playback`);
    loadStill(Number(slide.dataset.pointCount), signal);
  }

  const step = (offset) => select((active + offset + slides.length) % slides.length);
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
        step(event.key === "ArrowRight" ? 1 : -1);
        if (inTabs) choices[active].focus();
      } else if (inTabs && (event.key === "Home" || event.key === "End")) {
        event.preventDefault();
        select(event.key === "Home" ? 0 : slides.length - 1);
        choices[active].focus();
      }
    });
    let touchStart;
    const stage = canvas.closest(".replay-stage");
    stage.addEventListener("touchstart", ({ touches }) => {
      touchStart = touches.length === 1 ? touches[0] : undefined;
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

  select(0);
}
