import { spawn } from "node:child_process";
import { rmSync, mkdirSync } from "node:fs";

const dir = "out/blur";
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });

// 16 seconds = 480 frames @ 30fps, split evenly across 6 workers (80 frames each)
const chunks = [
  [0, 2.66667],
  [2.66667, 5.33334],
  [5.33334, 8],
  [8, 10.66667],
  [10.66667, 13.33334],
  [13.33334, 16],
];

const t0 = Date.now();
const run = (idx, from, to) =>
  new Promise((ok, fail) => {
    const p = spawn(
      process.execPath,
      ["motion/render.mjs", "blur", dir, "--from", String(from), "--to", String(to), "--step", "14", "--most", "10", "--dpr", "2"],
      { stdio: ["ignore", "pipe", "pipe"] },
    );
    p.stdout.on("data", (d) => {
      for (const line of d.toString().split(/\r?\n/)) {
        if (line && !line.includes("unseparated 0")) console.log(`[w${idx}] ${line}`);
      }
    });
    p.stderr.on("data", (d) => process.stderr.write(`[w${idx} err] ${d}`));
    p.on("close", (code) => (code ? fail(new Error(`worker ${idx} exited ${code}`)) : ok()));
  });

await Promise.all(chunks.map(([a, b], i) => run(i, a, b)));
console.log(`all 6 workers done in ${((Date.now() - t0) / 1e3).toFixed(1)} s`);
