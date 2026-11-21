import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { brotliCompressSync } from "node:zlib";

const root = new URL("../", import.meta.url);
const bundle = await mkdtemp(path.join(os.tmpdir(), "portfolio-recorded-build-"));
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("SWEEP_")));
const ids = ["trackdrive", "skidpad", "ebs"];

function build(overrides) {
  const result = spawnSync(process.execPath, ["scripts/build-vercel.mjs", "--require-recordings"], {
    cwd: root, env: { ...env, ...overrides }, encoding: "utf8",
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
  fails({}, /recorded build requires/);
  fails({ SWEEP_RECORDING_BLOB_PREFIX: "/" }, /non-empty replay bundle path/);
  fails({ SWEEP_RECORDING_BLOB_TOKEN: "fixture" }, /non-empty replay bundle path/);

  await writeClip(bundle, false);
  await writeFile(path.join(bundle, "decode.mjs"), `
    export function decodeFrame(bytes, { byteOffset, pointCount }) {
      const length = pointCount * 3;
      const output = new Uint8Array(length * 4);
      for (let index = 0; index < length; index++)
        for (let byte = 0; byte < 4; byte++)
          output[index * 4 + byte] = bytes[byteOffset + byte * length + index];
      return new Float32Array(output.buffer);
    }
  `);
  const local = { SWEEP_RECORDING_DIR: bundle };
  fails(local, /missing runs\.json/);
  const entries = ids.map((id) => ({ id, title: id, description: "CI fixture" }));
  const catalog = path.join(bundle, "runs.json");
  await writeFile(catalog, JSON.stringify(entries.slice(0, 2)));
  fails(local, /missing required replays: ebs/);
  for (const id of ids) await writeClip(path.join(bundle, "runs", id), true);
  fails(local, /runs\.json does not list ebs/);
  await writeFile(catalog, JSON.stringify(entries));

  const result = build(local);
  assert.equal(result.status, 0, result.stderr);
  const page = await readFile(new URL("dist/uq-racing.html", root), "utf8");
  assert.equal(page.match(/data-replay-card\b/g)?.length, ids.length);
  for (const id of ids) {
    assert.match(await readFile(new URL(`dist/lidar-${id}.html`, root), "utf8"), /recording\.mjs/);
    assert.ok((await readFile(new URL(`dist/recording/runs/${id}/cloud-1.bin.br`, root))).length);
  }
  await rename(catalog, path.join(bundle, "Runs.json"));
  fails(local, /missing runs\.json/);
  console.log("Recorded Vercel build verified all three replays and rejected incomplete bundles");
} finally {
  await rm(bundle, { recursive: true, force: true });
}
