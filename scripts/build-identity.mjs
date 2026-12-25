// Render the portfolio and its recordings into dist/.
import { copyFile, mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import vm from "node:vm";
import { createReadStream } from "node:fs";
import { Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { brotliCompressSync, createBrotliDecompress, gunzipSync, gzipSync } from "node:zlib";
import { near, pathTopics, view, clipPathToSensor, focalLength, project } from "../concept/identity/recording-camera.mjs";
import { flowPreview, toolchainPage } from "../concept/identity/m1.mjs";
import { createReplayMap } from "./build-replay-map.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = path.join(root, "concept/identity");
const output = path.join(root, "dist");
const read = (name) => readFile(path.join(source, name), "utf8");

const context = { window: {} };
vm.createContext(context);
for (const name of ["content.js", "views.js"])
  vm.runInContext(await read(name), context, { filename: name });
const { CN, CNViews: { site } } = context.window;

const assets = [
  "favicon.svg",
  "share.png",
  "christian.jpg",
  "channels.css",
  "hero.css",
  "site.css",
  "m1.css",
  "m1-article.css",
  "m1-demos.js",
  ...CN.racing.renders.flatMap(({ id }) =>
    [640, 1280, 1920].map((width) => `cars/${id}-${width}.webp`),
  ),
  ...CN.racing.renders.flatMap((car) =>
    [car, ...car.topics].flatMap(({ details = [] }) => details.map((detail) => detail.image)),
  ),
  ...CN.projects.flatMap((p) => p.board?.faces.map((face) => face.image) ?? []),
  "resume.css",
  "resume-licenses.txt",
  "fonts/ibm-plex-sans-regular.woff2",
  "fonts/ibm-plex-sans-semibold.woff2",
  "fonts/ibm-plex-sans-bold.woff2",
  "fonts/ibm-plex-sans-italic.woff2",
  "theme.js",
  "fonts/barlow-regular.woff2",
  "fonts/barlow-semibold.woff2",
  "fonts/barlow-condensed-extrabold.woff2",
  "fonts/BARLOW-OFL.txt",
  "channels.js",
  "content.js",
  "views.js",
];

// Fill the homepage's empty data-slot elements at build time.
function render(html, slots, file) {
  html = html.replace(
    /(<(\w+)\b[^>]*\bdata-slot="([\w-]+)"[^>]*>)(<\/\2>)/g,
    (_, open, tag, name, close) => {
      if (slots[name] == null)
        throw new Error(`${file}: no view for slot "${name}"`);
      return tag === "template" ? slots[name] : open + slots[name] + close;
    },
  );
  const empty = /data-slot="([\w-]+)"[^>]*><\/\w+>/.exec(html);
  if (empty) throw new Error(`${file}: slot "${empty[1]}" left empty`);
  return html;
}

// The verified recording stays outside Git. The hosting job supplies its directory.
const recording = process.env.SWEEP_RECORDING_DIR;
const requireRecordings = process.env.SWEEP_REQUIRE_RECORDINGS === "1";
const coneColors = new Set(["blue", "yellow", "orange", "unknown"]);
function optionalFile(file) {
  return readFile(file).catch((error) => {
    if (error.code !== "ENOENT") throw error;
  });
}

function parseCones(bytes, manifest, directory) {
  const cones = JSON.parse(gunzipSync(bytes));
  const valid = cones.version === 1 && cones.frame === manifest.frame &&
    Array.isArray(cones.frames) && cones.frames.length === manifest.frames.length &&
    cones.frames.every((frame, index) =>
      frame.timestampNs === manifest.frames[index].timestampNs &&
      Array.isArray(frame.detections) && frame.detections.every(({ position, color }) =>
        Array.isArray(position) && position.length === 3 &&
        position.every(Number.isFinite) && coneColors.has(color),
      ),
    );
  if (!valid) throw new Error(`Cone detections do not match the LiDAR recording in ${directory}`);
  return cones;
}

function carryConeColours(observed, mapped) {
  const matchRadius = 0.25;
  const claims = new Map();
  const candidates = observed.map(({ position: [x, y] }) =>
    mapped.filter((cone) => {
      const [mapX, mapY] = cone.position;
      if ((mapX - x) ** 2 + (mapY - y) ** 2 > matchRadius ** 2) return false;
      claims.set(cone, (claims.get(cone) ?? 0) + 1);
      return true;
    }));
  return observed.map((cone, index) => {
    const nearby = candidates[index];
    if (cone.color !== "unknown" || nearby.length !== 1 || claims.get(nearby[0]) !== 1) return cone;
    return { ...cone, color: nearby[0].color };
  });
}

async function readRecordedPaths(file) {
  try {
    const events = JSON.parse(gunzipSync(await readFile(file)));
    if (!events || typeof events !== "object" || Array.isArray(events))
      throw new Error("expected an object indexed by path topic");
    for (const [topic] of pathTopics) {
      const entries = events[topic];
      if (entries == null) continue;
      if (!Array.isArray(entries) || !entries.every((entry) => {
        const poses = entry?.poses;
        return poses == null || (Array.isArray(poses) && poses.every((pose) =>
          Array.isArray(pose?.position) && pose.position.length === 3 &&
          pose.position.every(Number.isFinite)));
      }))
        throw new Error(`invalid poses for ${topic}`);
    }
    return events;
  } catch (error) {
    throw new Error(`Invalid LiDAR paths ${file}: ${error.message}`, { cause: error });
  }
}

async function readRecording(directory, { overview = false } = {}) {
  const manifest = JSON.parse(await readFile(path.join(directory, "manifest.json"), "utf8"));
  const cloudFiles = manifest.chunks ?? [manifest.data];
  if (
    !cloudFiles.length || new Set(cloudFiles).size !== cloudFiles.length ||
    !cloudFiles.every((file) => /^[a-z0-9-]+\.bin\.br$/.test(file) && !/^(still|map|stream-\d+)\.bin\.br$/.test(file)) ||
    (manifest.paths && manifest.paths.data !== "paths.json.gz") ||
    !Array.isArray(manifest.frames) || !manifest.frames.length ||
    !Number.isFinite(manifest.durationSeconds)
  ) throw new Error(`Invalid LiDAR manifest in ${directory}`);

  const lengths = manifest.chunks ? [] : [0];
  let chunk = manifest.chunks ? -1 : 0;
  let previousTime = 0;
  for (const frame of manifest.frames) {
    if (manifest.chunks && frame.chunk === chunk + 1) {
      chunk++;
      lengths.push(0);
    }
    if (chunk < 0 || (manifest.chunks ? frame.chunk !== chunk : frame.chunk != null) ||
        frame.byteOffset !== lengths[chunk] ||
        !Number.isSafeInteger(frame.byteLength) || frame.byteLength < 0 ||
        frame.byteLength !== frame.pointCount * 12 ||
        !Number.isSafeInteger(frame.pointCount) ||
        !Number.isFinite(frame.timeSeconds) || frame.timeSeconds < previousTime ||
        frame.timeSeconds > manifest.durationSeconds)
      throw new Error(`Invalid LiDAR frame index in ${directory}`);
    lengths[chunk] += frame.byteLength;
    previousTime = frame.timeSeconds;
  }
  if (lengths.length !== cloudFiles.length || !lengths.some(Boolean))
    throw new Error(`LiDAR files do not match the frame index in ${directory}`);
  const assets = ["manifest.json", ...cloudFiles];
  if (manifest.paths) assets.push(manifest.paths.data);
  const [labels, measurements, events] = await Promise.all([
    optionalFile(path.join(directory, "cones.json.gz")),
    optionalFile(path.join(directory, "cones-observed.json.gz")),
    manifest.paths && readRecordedPaths(path.join(directory, manifest.paths.data)),
  ]);
  const mapped = labels && parseCones(labels, manifest, directory);
  let cones = mapped;
  let coneAsset = labels;
  if (measurements) {
    cones = parseCones(measurements, manifest, directory);
    if (mapped) {
      cones.frames.forEach((frame, index) => {
        frame.detections = carryConeColours(frame.detections, mapped.frames[index].detections);
      });
    }
    coneAsset = gzipSync(JSON.stringify(cones));
  }

  const map = overview ? createReplayMap(manifest.frames, cones?.frames) : null;
  if (requireRecordings || map) {
    for (const [index, name] of cloudFiles.entries()) {
      const file = path.join(directory, name);
      try {
        const expected = lengths[index];
        let length = 0;
        await pipeline(createReadStream(file), createBrotliDecompress(), new Writable({
          write(bytes, _encoding, done) {
            length += bytes.length;
            if (length > expected) return done(new Error(`expected ${expected} decoded bytes, read at least ${length}`));
            try {
              map?.write(bytes);
              done();
            } catch (error) {
              done(error);
            }
          },
        }));
        if (length !== expected) throw new Error(`expected ${expected} decoded bytes, read ${length}`);
      } catch (error) {
        throw new Error(`Invalid LiDAR cloud ${file}: ${error.message}`, { cause: error });
      }
    }
  }

  const sizes = await Promise.all(assets.map(async (file) => (await stat(path.join(directory, file))).size));
  if (coneAsset) assets.push("cones.json.gz");
  return {
    directory,
    ...map?.finish(),
    assets,
    assetPath: "recording",
    sizeMB: sizes.reduce((count, size) => count + size, coneAsset?.length ?? 0) / 1e6,
    cones: Boolean(coneAsset),
    coneAsset,
    classifiedCones: !measurements && cones?.frames.some(({ detections }) =>
      detections.some(({ color }) => color === "blue" || color === "yellow")),
    pathStyles: pathTopics.flatMap(([topic, , dash]) => {
      const visible = events?.[topic] && manifest.frames.some((frame) =>
        frame.mapFromLaserRowMajor && events[topic][frame.pathEvents?.[topic]?.index]?.poses?.length > 1);
      return visible ? [dash.length ? "dashed" : "solid"] : [];
    }),
    duration: manifest.durationSeconds,
    frameCount: manifest.frames.length,
    manifest,
    events,
    coneFrames: cones?.frames,
    recorded: new Intl.DateTimeFormat("sv-SE", { timeZone: "Australia/Brisbane" }).format(
      new Date(Number(BigInt(manifest.frames[0].timestampNs) / 1000000n)),
    ),
  };
}

function recordingAsset(recording, file) {
  if (file === "cones.json.gz") return recording.coneAsset;
  return { from: path.resolve(recording.directory, file) };
}

function inReplayView(point) {
  // The replay stage is 2:1 until its phone-height minimum takes over.
  if (point[2] < near) return false;
  const [x, y] = project(point, 2, 1, focalLength(2, 1));
  return x > 0 && x < 2 && y > 0 && y < 1;
}

async function replayStill(replay) {
  const { manifest, coneFrames, directory, events } = replay;
  let selected;
  let best = -1;
  for (const [index, frame] of manifest.frames.entries()) {
    if (!frame.pointCount) continue;
    const paths = {};
    const transform = frame.mapFromLaserRowMajor;
    if (transform) {
      for (const [topic] of pathTopics) {
        const poses = events?.[topic]?.[frame.pathEvents?.[topic]?.index]?.poses;
        if (poses?.length > 1) paths[topic] = poses;
      }
    }
    const cones = (coneFrames?.[index]?.detections ?? []).filter(({ color }) =>
      !replay.classifiedCones || color !== "unknown");
    const pathVisible = Object.values(paths).some((poses) =>
      clipPathToSensor(poses, transform).some((polyline) =>
        polyline.some((point) => inReplayView(view(...point)))));
    const hasBlue = cones.some(({ color }) => color === "blue");
    const hasYellow = cones.some(({ color }) => color === "yellow");
    const visibleCones = cones.filter(({ position }) => inReplayView(view(...position)));
    const blueVisible = visibleCones.some(({ color }) => color === "blue");
    const yellowVisible = visibleCones.some(({ color }) => color === "yellow");
    const score = Number(visibleCones.length > 0) + 2 * (Number(pathVisible) + Number(hasBlue) + Number(hasYellow)) +
      8 * (Number(blueVisible) + Number(yellowVisible));
    if (score <= best) continue;
    selected = {
      frame,
      overlay: {
        transform,
        road: frame.road,
        paths: Object.fromEntries(Object.entries(paths).map(([topic, poses]) =>
          [topic, poses.map(({ position }) => ({ position }))])),
        cones,
      },
    };
    best = score;
    if (pathVisible && blueVisible && yellowVisible) break;
  }

  const { pointCount, byteLength, byteOffset, chunk } = selected.frame;
  if (byteLength !== pointCount * 12)
    throw new Error(`Invalid LiDAR preview frame in ${directory}`);
  const source = createReadStream(path.join(directory, manifest.chunks?.[chunk] ?? manifest.data));
  const decoded = createBrotliDecompress();
  source.on("error", (error) => decoded.destroy(error));
  source.pipe(decoded);
  const frame = Buffer.alloc(byteLength);
  let written = 0;
  let skip = byteOffset;
  try {
    for await (const bytes of decoded) {
      const start = Math.min(skip, bytes.length);
      skip -= start;
      written += bytes.copy(frame, written, start);
      if (written === frame.length)
        return { pointCount, bytes: brotliCompressSync(frame), overlay: selected.overlay };
    }
    throw new Error(`Incomplete LiDAR preview frame in ${directory}`);
  } finally {
    source.destroy();
  }
}

let scan;
let replays = [];
if (recording) {
  scan = await readRecording(recording);
  if (scan.manifest.chunks)
    throw new Error("The homepage requires a single-file LiDAR clip");
  if (!(await readFile(path.join(recording, "decode.mjs"), "utf8")).trim())
    throw new Error("The replay bundle has an empty decode.mjs");
  scan.assets.push("decode.mjs");
  scan.sizeMB = Math.round(scan.sizeMB);
  scan.poster = await optionalFile(path.join(recording, "recording-poster.webp"));
  scan.portraitPoster = await optionalFile(path.join(recording, "recording-poster-portrait.webp"));
  scan.lightPoster = await optionalFile(path.join(recording, "recording-poster-light.webp"));
  scan.lightPortraitPoster = await optionalFile(path.join(recording, "recording-poster-portrait-light.webp"));
  const catalog = await optionalFile(path.join(recording, "runs.json"));
  const files = await readdir(path.join(recording, "runs"), { withFileTypes: true }).catch((error) => {
    if (error.code !== "ENOENT") throw error;
    return [];
  });
  const runFolders = files.filter((file) => file.isDirectory() || file.isSymbolicLink());
  if (!catalog && (requireRecordings || runFolders.length))
    throw new Error("The replay bundle is missing runs.json");
  const entries = catalog ? JSON.parse(catalog) : [];
  if (catalog && (!Array.isArray(entries) || !entries.length))
    throw new Error("runs.json must list at least one replay");
  const ids = new Set();
  for (const { id, title, description } of entries) {
    if (typeof id !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) ||
        typeof title !== "string" || !title.trim() || typeof description !== "string" || ids.has(id))
      throw new Error(`Invalid LiDAR recording entry: ${id}`);
    ids.add(id);
  }
  for (const folder of runFolders)
    if (!ids.has(folder.name)) throw new Error(`runs.json does not list ${folder.name}`);
  if (requireRecordings) {
    const missing = ["trackdrive", "skidpad", "ebs"].filter((id) => !ids.has(id));
    if (missing.length) throw new Error(`runs.json is missing required replays: ${missing.join(", ")}`);
  }
  replays = await Promise.all(entries.map(async ({ id, title, description }) => ({
    ...await readRecording(path.join(recording, "runs", id), { overview: true }),
    assetPath: `recording/runs/${id}`,
    href: `lidar-${id}.html`,
    id, title, description,
  })));
  const trackdrive = replays.findIndex((replay) => replay.href === "lidar-trackdrive.html");
  if (trackdrive >= 0) {
    const [primary] = replays.splice(trackdrive, 1);
    replays.unshift(primary);
  } else {
    replays.unshift({
      ...scan,
      id: "trackdrive",
      href: "lidar-trackdrive.html",
      title: "Trackdrive clip",
      description: "An excerpt from a recorded Trackdrive run.",
    });
  }
}

const files = new Map(); // output path -> text, bytes or source path
let html = await read("site.html");
if (scan) {
  html = html.replace(
    '<script src="scan.js"></script>',
    '<script type="module" src="recording.mjs"></script>',
  );
  assets.push("recording.mjs", "recording-camera.mjs", "replay-map.mjs", "replay-camera.mjs",
    "replay-car.mjs", "replay-car-canvas.mjs", "replay-road.mjs", "replay-points.mjs", "replay-view.mjs", "replay.css");
  assets.push("cars/a48-paint.webp");
  files.set("recording/a48-exterior.bin.br", { from: "cars/a48-exterior.bin.br" });
  if (scan.poster) files.set("recording-poster.webp", scan.poster);
  if (scan.portraitPoster) files.set("recording-poster-portrait.webp", scan.portraitPoster);
  if (scan.lightPoster) files.set("recording-poster-light.webp", scan.lightPoster);
  if (scan.lightPortraitPoster) files.set("recording-poster-portrait-light.webp", scan.lightPortraitPoster);
  for (const file of scan.assets)
    files.set(`recording/${file}`, recordingAsset(scan, file));
} else {
  assets.push("scan.js");
}

const demo = flowPreview();
files.set("index.html", render(html, site.slots(CN, { recording: scan, demo }), "site.html"));
files.set("resume.html", site.resumePage(CN));
for (const project of CN.projects) {
  files.set(`work/${project.id}.html`, site.projectPage(CN, project, toolchainPage, replays));
}

for (const replay of replays) {
  const still = await replayStill(replay);
  replay.stillPointCount = still.pointCount;
  files.set(`${replay.assetPath}/still.bin.br`, still.bytes);
  files.set(`${replay.assetPath}/still.json`, JSON.stringify(still.overlay));
  if (replay.map) {
    files.set(`${replay.assetPath}/map.bin.br`, replay.map);
    const { durationSeconds, paths } = replay.manifest;
    const index = { durationSeconds, paths, ...replay.stream.manifest };
    files.set(`${replay.assetPath}/stream.json.gz`, gzipSync(JSON.stringify(index)));
    for (const [name, data] of replay.stream.files) files.set(`${replay.assetPath}/${name}`, data);
    const surfaces = replay.manifest.frames.map(({ road }, i) =>
      [road, replay.coneFrames?.[i].detections.map(({ baseZ }) => baseZ)]);
    files.set(`${replay.assetPath}/road.json.gz`, gzipSync(JSON.stringify(surfaces)));
  }
  files.set(replay.href, site.replayPage(CN, replay, replays));
  if (replay.assetPath !== "recording")
    for (const file of replay.assets)
      files.set(`${replay.assetPath}/${file}`, recordingAsset(replay, file));
}
files.set("uq-racing.html", site.teamPage(CN, replays));

for (const asset of assets) files.set(asset, { from: asset });

// Everything is rendered before the old build is removed.
await rm(output, { recursive: true, force: true });
for (const [relative, value] of files) {
  const destination = path.join(output, relative);
  await mkdir(path.dirname(destination), { recursive: true });
  if (typeof value === "string" || Buffer.isBuffer(value)) await writeFile(destination, value);
  else await copyFile(path.resolve(source, value.from), destination);
}

// Regenerate the checked-in PDF only on request. Normal deployments need no browser.
const resume = path.join(source, "resume.pdf");
if (process.argv.includes("--print-resume")) {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.emulateMedia({ media: "print", colorScheme: "light" });
    await page.goto(pathToFileURL(path.join(output, "resume.html")).href);
    await page.evaluate(async () => {
      // Relative links in a downloaded PDF would point to the build machine.
      for (const link of document.querySelectorAll(".resume a[href]")) {
        if (link.protocol === "file:") link.removeAttribute("href");
      }
      await document.fonts.ready;
    });
    await page.pdf({ path: resume, preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
  } finally {
    await browser.close();
  }
}
await copyFile(resume, path.join(output, "resume.pdf"));
console.log(`Built ${files.size + 1} files in dist/`);
