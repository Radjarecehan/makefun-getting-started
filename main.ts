// Name the Final Boss — entry program.
// Writes one boss name to /output/entry.txt.
//
// The name: "The Last Lullaby" — a concrete noun with a twist in the last
// word (a lullaby as the last thing you hear). Three words, epic when spoken
// aloud, memorable days later, and fresh: not a blend of familiar fantasy
// name parts. It hints at menace without explaining it, and at 16 characters
// it is small enough to win the size tie-break.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BOSS_NAME = "The Last Lullaby";

function resolveOutputDir(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
}

function validateName(text: string): void {
  const chars = [...text].length;
  if (chars < 1 || chars > 60) {
    throw new Error(`boss name must be 1-60 characters, got ${chars}`);
  }
  if (text.trim().length === 0) {
    throw new Error("boss name must not be only whitespace");
  }
}

function main(): void {
  const text = BOSS_NAME;
  validateName(text);
  // Gate counts characters, but the tie-break counts bytes: keep both small.
  const bytes = Buffer.byteLength(text, "utf8");
  if (bytes !== text.length) {
    throw new Error(`boss name must be pure ASCII, got ${bytes} bytes`);
  }
  if (text.endsWith("\n")) {
    throw new Error("boss name must not end with a newline");
  }
  const dir = resolveOutputDir();
  mkdirSync(dir, { recursive: true });
  const out = join(dir, "entry.txt");
  writeFileSync(out, text, "utf8");
  const back = readFileSync(out, "utf8");
  if (back !== text) {
    throw new Error("read-back mismatch: entry.txt does not match the boss name");
  }
  // Hash check: the file on disk must be byte-identical to the name in code.
  const writtenHash = createHash("sha256").update(back, "utf8").digest("hex");
  const expectedHash = createHash("sha256").update(text, "utf8").digest("hex");
  if (writtenHash !== expectedHash) {
    throw new Error("hash mismatch: entry.txt bytes differ from the boss name");
  }
  console.log(`wrote ${out} (${text.length} chars, sha256 ${writtenHash})`);
}

main();
