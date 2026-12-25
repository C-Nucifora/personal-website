import { near } from "./recording-camera.mjs";
import { cameraState, projection, routeBounds, transform } from "./replay-camera.mjs";
import { pointLayer } from "./replay-points.mjs";
import { carLayer } from "./replay-car.mjs";
import { drawCones, linkMappedCones, roadHeight } from "./replay-road.mjs";
import { decodeReplayMap } from "./replay-map.mjs";

function drawRoute(ctx, camera, route, light) {
  ctx.save();
  ctx.lineJoin = "round";
  ctx.beginPath();
  let visible = false;
  for (let i = 0; i < route.length; i += 3) {
    const p = transform(camera.world, route[i], route[i + 1], route[i + 2] - 1.1);
    if (p[2] < near) {
      visible = false;
      continue;
    }
    const [x, y] = camera.project(p);
    if (visible) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
    visible = true;
  }
  ctx.lineWidth = 4;
  ctx.strokeStyle = light ? "#ffffffbf" : "#102031bf";
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = light ? "#7546c9" : "#cfb1ff";
  ctx.stroke();
  ctx.restore();
}

export function createReplayView(ctx, redraw, loadMap, loadMesh) {
  const canvas = ctx.canvas;
  const player = canvas.closest(".replay");
  const controls = player.querySelector(".camera-controls");
  const orbit = player.querySelector(".orbit-controls");
  const panButton = orbit.querySelector('[data-camera-action="pan"]');
  const views = player.querySelectorAll("[data-view]");
  const toggle = player.querySelector("[data-slam]");
  const legend = player.querySelector(".map-key");
  const message = player.querySelector(".map-status");
  const clouds = pointLayer(ctx, redraw);
  const car = carLayer(ctx, redraw, loadMesh);
  const pointers = new Map();
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let state, previousView, camera, map, cachedMap, request, road;
  let transition, panning = false;

  // Buttons and wheels have a target. Drag gestures take over the exact
  // view on screen, without waiting for the last button move to finish.
  function currentView(now) {
    if (!transition) return state;
    const { from, start, duration } = transition;
    const t = (now - start) / duration;
    if (t >= 1 || reducedMotion.matches) {
      transition = null;
      return state;
    }
    const amount = 1 - (1 - t) ** 3;
    const mix = (a, b) => a + (b - a) * amount;
    return {
      ...state,
      yaw: mix(from.yaw, state.yaw),
      elevation: mix(from.elevation, state.elevation),
      panX: mix(from.panX, state.panX),
      panY: mix(from.panY, state.panY),
      distance: mix(from.distance, state.distance),
      zoom: from.zoom * (state.zoom / from.zoom) ** amount,
      target: from.target.map((v, i) => mix(v, state.target[i])),
    };
  }
  function ease(duration) {
    if (reducedMotion.matches) return;
    const start = performance.now();
    transition = { from: { ...currentView(start) }, start, duration };
  }

  function selectMode(mode) {
    state.mode = mode;
    if (player.dataset.camera !== mode) {
      player.dataset.camera = mode;
      orbit.hidden = mode !== "orbit";
      for (const button of views)
        button.setAttribute("aria-pressed", String(button.dataset.view === mode));
    }
    redraw();
  }

  function preset(mode, animate = true) {
    setPan(false);
    const next = cameraState(mode, Boolean(map));
    if (animate && state?.fixed === next.fixed) {
      ease(260);
      // A reset after several orbits takes the shortest way back.
      const yaw = transition?.from.yaw ?? state.yaw;
      next.yaw += Math.round((yaw - next.yaw) / (2 * Math.PI)) * 2 * Math.PI;
    } else transition = null;
    state = next;
    selectMode(mode);
  }
  for (const button of views)
    button.addEventListener("click", () => preset(button.dataset.view));

  function closeMap() {
    request?.abort();
    request = null;
    message.textContent = "";
    legend.hidden = true;
    toggle.setAttribute("aria-checked", "false");
    if (map) {
      map = null;
      transition = null;
      state = previousView;
      setPan(false);
      selectMode(state.mode);
    }
  }

  toggle.addEventListener("click", async () => {
    if (request || map) return closeMap();
    request = new AbortController();
    const { signal } = request;
    toggle.setAttribute("aria-checked", "true");
    try {
      if (!cachedMap) {
        message.textContent = "Loading course map…";
        const buffer = await loadMap(signal);
        if (signal.aborted) return;
        const data = decodeReplayMap(buffer);
        cachedMap = { ...data, bounds: routeBounds(data.route) };
      }
      map = cachedMap;
      previousView = state;
      request = null;
      message.textContent = "";
      legend.hidden = false;
      preset("top", false);
    } catch {
      if (signal.aborted) return;
      closeMap();
      message.textContent = "Map unavailable. Switch SLAM map on to retry.";
    }
  });

  function rotate(x, y) {
    state.yaw += x;
    state.elevation = Math.min(Math.PI / 2, Math.max(0, state.elevation + y));
    selectMode("orbit");
  }
  function pan(dx, dy) {
    state.panX += dx;
    state.panY += dy;
    selectMode("orbit");
  }
  function setPan(enabled) {
    panning = enabled;
    panButton.setAttribute("aria-pressed", String(enabled));
    player.toggleAttribute("data-pan", enabled);
    for (const button of orbit.querySelectorAll("button")) {
      if (button === panButton) continue;
      const dir = button.dataset.cameraAction;
      const verb = enabled ? "Pan" : ["up", "down"].includes(dir) ? "Tilt" : "Rotate";
      button.title = verb + " " + dir;
      button.setAttribute("aria-label", button.title);
    }
  }
  function zoom(factor) {
    const next = state.zoom * factor;
    if (!Number.isFinite(next) || next <= 0) return;
    state.zoom = Math.min(next, (camera?.distance ?? state.distance) / near);
    redraw();
  }
  function action(name, shift = false) {
    if (name === "reset") return preset(map ? "top" : "follow");
    if (name === "pan") return setPan(!panning);
    ease(155);
    if (name === "in" || name === "out") return zoom(name === "in" ? 1.25 : 0.8);
    const x = Number(name === "right") - Number(name === "left");
    const y = Number(name === "up") - Number(name === "down");
    if (shift || panning) pan(-x / 12, y / 12);
    else rotate(x * Math.PI / 12, y * Math.PI / 18);
  }
  for (const button of player.querySelectorAll("[data-camera-action]"))
    button.addEventListener("click", (e) => action(button.dataset.cameraAction, e.shiftKey));

  const keys = new Map(Object.entries({
    ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
    "+": "in", "=": "in", "-": "out", Home: "reset",
  }));
  canvas.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Escape") return preset("follow");
    if (!keys.has(e.key)) return;
    e.preventDefault();
    action(keys.get(e.key), e.shiftKey);
  });

  // Let the browser scroll the page unless the visitor chose to explore.
  canvas.addEventListener("wheel", (e) => {
    if (e.ctrlKey || e.metaKey || (document.activeElement !== canvas &&
        !player.contains(document.activeElement?.closest('[data-view="orbit"], [data-camera-action]')))) return;
    e.preventDefault();
    const height = camera?.height ?? canvas.clientHeight;
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? height : 1;
    ease(110);
    zoom(Math.exp(-e.deltaY * unit / height));
  }, { passive: false });

  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || (e.pointerType === "touch" && state.mode !== "orbit")) return;
    state = currentView(performance.now());
    transition = null;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, e);
  });
  canvas.addEventListener("lostpointercapture", e => pointers.delete(e.pointerId));
  canvas.addEventListener("pointermove", (e) => {
    const previous = pointers.get(e.pointerId);
    if (!previous) return;
    pointers.set(e.pointerId, e);
    const dx = (e.clientX - previous.clientX) / (camera?.width ?? canvas.clientWidth);
    const dy = (e.clientY - previous.clientY) / (camera?.height ?? canvas.clientHeight);
    if (!dx && !dy) return;
    if (pointers.size === 2) {
      const other = Array.from(pointers.values()).find(p => p.pointerId !== e.pointerId);
      const gap = p => Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY);
      if (gap(previous) && gap(e)) zoom(gap(e) / gap(previous));
      pan(dx / 2, dy / 2);
    } else if (e.shiftKey || panning) pan(dx, dy);
    else rotate(-dx * Math.PI * 2, dy * Math.PI);
  });

  player.querySelector(".replay-tools").hidden = controls.hidden = false;
  return {
    reset() {
      pointers.clear();
      closeMap();
      cachedMap = null;
      toggle.hidden = !canvas.hasAttribute("data-has-map");
      clouds.reset();
      car.reset();
      preset("follow", false);
    },
    render(points, pose, width, height, light, surface, next, fraction) {
      road = surface ?? [0, 0, -1.05];
      const view = currentView(performance.now());
      if (transition) redraw();
      camera = projection(view, width, height, pose, map, road, next, fraction);
      clouds.draw(camera, points, map, light);
      if (map && camera.world) drawRoute(ctx, camera, map.route, light);
      return camera.focal;
    },
    view: (x, y) => transform(camera.local, x, y, roadHeight(road, x, y)),
    linkMappedCones,
    cones: (detections, light, fraction) =>
      drawCones(ctx, camera, road, detections, canvas.dataset.coneOverlay === "classified", light, fraction),
    project: point => camera.project(point),
    car: light => car.draw(camera, light),
    get exploring() { return state.mode === "orbit"; },
  };
}
