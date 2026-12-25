import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { brotliCompressSync, brotliDecompressSync, gzipSync } from "node:zlib";
import { decodeReplayMap } from "../concept/identity/replay-map.mjs";
import { cameraState, projection, routeBounds, transform } from "../concept/identity/replay-camera.mjs";

const root = new URL("../", import.meta.url);
const scratch = await mkdtemp(path.join(os.tmpdir(), "portfolio-recorded-build-"));
const project = path.join(scratch, "site");
const bundle = path.join(scratch, "bundle");
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("SWEEP_")));
const ids = ["trackdrive", "skidpad", "ebs"];

function build(overrides) {
  const result = spawnSync("npm", ["run", "build:vercel", "--", "--require-recordings"], {
    cwd: project, env: { ...env, ...overrides }, encoding: "utf8",
  });
  if (result.error) throw result.error;
  return result;
}

function fails(overrides, message) {
  const result = build(overrides);
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, message);
}

async function writeClip(directory, chunks) {
  // One shuffled Float32 XYZ point per frame, matching the exported layout.
  const clouds = brotliCompressSync(Buffer.from([0, 0, 0, 0, 0, 0, 0, 160, 0, 0, 64, 0]));
  const files = chunks ? ["cloud-0.bin.br", "cloud-1.bin.br"] : ["lidar.bin.br"];
  await mkdir(directory, { recursive: true });
  for (const file of files) await writeFile(path.join(directory, file), clouds);
  await writeFile(path.join(directory, "manifest.json"), JSON.stringify({
    version: 1,
    frame: "laser_link",
    pointCount: files.length,
    durationSeconds: files.length / 10,
    ...(chunks ? { chunks: files } : { data: files[0] }),
    frames: files.map((_, index) => ({
      timestampNs: String(1_700_000_000_000_000_000n + BigInt(index) * 100_000_000n),
      timeSeconds: index / 10,
      pointCount: 1,
      byteLength: 12,
      byteOffset: 0,
      ...(chunks ? { chunk: index } : {}),
    })),
  }));
}

try {
  const config = JSON.parse(await readFile(new URL("vercel.json", root), "utf8"));
  assert.equal(config.buildCommand, "npm run build:vercel -- --require-recordings");
  for (const file of ["package.json", "scripts/build-vercel.mjs", "scripts/build-identity.mjs", "scripts/build-replay-map.mjs", "concept/identity"])
    await cp(new URL(file, root), path.join(project, file), { recursive: true });
  fails({}, /recorded build requires/);
  fails({ SWEEP_RECORDING_BLOB_PREFIX: "/" }, /non-empty replay bundle path/);
  fails({ SWEEP_RECORDING_BLOB_TOKEN: "fixture" }, /non-empty replay bundle path/);
  const blob = path.join(project, "node_modules/@vercel/blob");
  await mkdir(blob, { recursive: true });
  await writeFile(path.join(blob, "package.json"), JSON.stringify({ exports: "./index.mjs" }));
  await writeFile(path.join(blob, "index.mjs"), `
    export async function list() {
      return { blobs: [{ pathname: "fixture/runs/Bad_Name/manifest.json", size: 12 }], hasMore: false };
    }
    export async function get() { throw new Error("Unexpected fixture download"); }
  `);
  fails({ SWEEP_RECORDING_BLOB_PREFIX: "fixture", SWEEP_RECORDING_BLOB_TOKEN: "fixture" }, /Invalid replay folder: Bad_Name/);

  await writeClip(bundle, false);
  const local = { SWEEP_RECORDING_DIR: bundle };
  const decoder = path.join(bundle, "decode.mjs");
  await writeFile(decoder, " ");
  fails(local, /empty decode\.mjs/);
  await writeFile(decoder, `
    export function decodeFrame(bytes, { byteOffset, pointCount }) {
      const length = pointCount * 3;
      const output = new Uint8Array(length * 4);
      for (let index = 0; index < length; index++)
        for (let byte = 0; byte < 4; byte++)
          output[index * 4 + byte] = bytes[byteOffset + byte * length + index];
      return new Float32Array(output.buffer);
    }
  `);
  fails(local, /missing runs\.json/);
  const entries = ids.map((id) => ({ id, title: id, description: "CI fixture" }));
  const catalog = path.join(bundle, "runs.json");
  await writeFile(catalog, "{");
  fails(local, /SyntaxError/);
  await writeFile(catalog, JSON.stringify(entries.slice(0, 2)));
  fails(local, /missing required replays: ebs/);
  for (const id of ids) await writeClip(path.join(bundle, "runs", id), true);
  fails(local, /runs\.json does not list ebs/);
  await writeFile(catalog, JSON.stringify(entries));
  const heroManifest = path.join(bundle, "manifest.json");
  const hero = JSON.parse(await readFile(heroManifest, "utf8"));
  await writeFile(heroManifest, JSON.stringify({
    ...hero, frames: hero.frames.map((frame) => ({ ...frame, byteOffset: 12 })),
  }));
  fails(local, /Invalid LiDAR frame index/);
  const heroCloud = path.join(bundle, "lidar.bin.br");
  const originalHero = await readFile(heroCloud);
  await writeFile(heroManifest, JSON.stringify(hero));
  await writeFile(heroCloud, brotliCompressSync(Buffer.alloc(8)));
  fails(local, /Invalid LiDAR cloud.*lidar\.bin\.br.*expected 12 decoded bytes, read 8/);
  await writeFile(heroCloud, originalHero);
  const paths = path.join(bundle, "paths.json.gz");
  await writeFile(heroManifest, JSON.stringify({ ...hero, paths: { data: "paths.json.gz" } }));
  await writeFile(paths, "invalid gzip");
  fails(local, /Invalid LiDAR paths.*paths\.json\.gz/);
  await writeFile(paths, gzipSync(JSON.stringify({ "/planned_path_viz": [{ poses: [{}] }] })));
  fails(local, /invalid poses for \/planned_path_viz/);
  await writeFile(paths, gzipSync(JSON.stringify({ "/planned_path_viz": [{ poses: [{ position: [0, 0, 0] }] }] })));

  const finalChunk = path.join(bundle, "runs", "ebs", "cloud-1.bin.br");
  const originalChunk = await readFile(finalChunk);
  await rename(finalChunk, `${finalChunk}.missing`);
  fails(local, /Invalid LiDAR cloud.*cloud-1\.bin\.br.*ENOENT/);
  await writeFile(finalChunk, Buffer.from("invalid Brotli"));
  fails(local, /Invalid LiDAR cloud.*cloud-1\.bin\.br/);
  await writeFile(finalChunk, brotliCompressSync(Buffer.alloc(8)));
  fails(local, /expected 12 decoded bytes, read 8/);
  await writeFile(finalChunk, brotliCompressSync(Buffer.alloc(16)));
  fails(local, /expected 12 decoded bytes, read at least 16/);
  await writeFile(finalChunk, originalChunk);
  const runManifest = path.join(bundle, "runs", "ebs", "manifest.json");
  const run = JSON.parse(await readFile(runManifest, "utf8"));
  await writeFile(runManifest, JSON.stringify({ ...run, chunks: [...run.chunks, "unused.bin.br"] }));
  fails(local, /LiDAR files do not match the frame index/);
  await writeFile(runManifest, JSON.stringify(run));

  // A point five metres ahead, before and after a 90° turn and a metre of travel.
  // Leave the other clips without poses to exercise scan-only playback.
  run.frames[0].mapFromLaserRowMajor = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  run.frames[1].mapFromLaserRowMajor = [0, -1, 0, 1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  await writeFile(runManifest, JSON.stringify(run));

  const result = build(local);
  assert.equal(result.status, 0, result.stderr);
  const built = (file) => readFile(path.join(project, "dist", file));
  const page = (await built("uq-racing.html")).toString();
  const mapBytes = brotliDecompressSync(await built("recording/runs/ebs/map.bin.br"));
  const map = decodeReplayMap(Uint8Array.from(mapBytes).buffer);
  assert.deepEqual([...map.route], [0, 0, 0, 1, 0, 0]);
  assert.deepEqual([...map.points], [-4, 0, 0, 0, 5, 0]);
  // The live return and its map cell must coincide with either camera anchor.
  const pose = run.frames[1].mapFromLaserRowMajor;
  const bounds = routeBounds(map.route);
  for (const mode of ["follow", "orbit", "top"]) {
    const camera = projection(cameraState(mode, true), 800, 400, pose, { bounds });
    const local = transform(camera.local, 0, 5, 0);
    const world = transform(camera.world, -4, 0, 0);
    assert.ok(local.every((v, i) => Math.abs(v - world[i]) < 1e-5), mode);
  }
  assert.throws(() => decodeReplayMap(new ArrayBuffer(8)), /Invalid LiDAR overview/);
  await assert.rejects(built("recording/runs/skidpad/map.bin.br"), { code: "ENOENT" });
  assert.equal(page.match(/data-replay-card\b/g)?.length, ids.length);
  assert.match(page, /href="#vehicle-control"/);
  assert.match(page, /id="vehicle-control"/);
  assert.match(page, /data-slam role="switch"/);
  assert.doesNotMatch((await built("index.html")).toString(), /replay\.css|data-slam/);
  for (const file of ["replay.css", "replay-view.mjs", "replay-map.mjs", "replay-camera.mjs", "replay-car.mjs", "replay-points.mjs"])
    assert.ok((await built(file)).length);
  for (const file of ["manifest.json", "lidar.bin.br", "decode.mjs", "paths.json.gz"])
    assert.ok((await built(`recording/${file}`)).length);
  for (const id of ids) {
    const standalone = (await built(`lidar-${id}.html`)).toString();
    assert.match(standalone, /recording\.mjs/);
    assert.ok(standalone.includes(`uq-racing.html?run=${id}#recordings`));
    assert.equal(standalone.includes("data-has-map"), id === "ebs");
    for (const file of ["cloud-1.bin.br", "still.bin.br", "still.json"])
      assert.ok((await built(`recording/runs/${id}/${file}`)).length);
  }
  await rename(catalog, `${catalog}.missing`);
  fails(local, /missing runs\.json/);
  console.log("Recorded Vercel build verified all three replays and rejected incomplete bundles");
} finally {
  await rm(scratch, { recursive: true, force: true });
}
