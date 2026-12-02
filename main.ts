// Where the GPS Finally Gives Up — the one line a navigation device says
// out loud at the moment it finally stops trying to place you.
//
// The line: a flat system announcement, two beats — the device quits, then
// leaves the driver without a way home. No recalculating, no signal-loss
// stock phrasing, no addressing the judge: the device speaks for itself.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LINE = "I quit. Good luck getting home.";

// No control characters anywhere in the line: CR, LF and tab are caught by
// the single-line check above, this catches the rest (0x00-0x1F, 0x7F).
function checkNoControlChars(text: string): void {
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (code < 0x20 || code === 0x7f) {
      throw new Error("entry line must not contain control characters");
    }
  }
}

// Gate: UTF-8 text of 1 to 200 characters, not only whitespace, one line,
// no control characters. Anything outside the gate is never judged.
function validateLine(text: string): void {
  if (text.length === 0) {
    throw new Error("entry line must not be empty");
  }
  if (text.trim().length === 0) {
    throw new Error("entry line must not be only whitespace");
  }
  if (text.length < 1 || text.length > 200) {
    throw new Error(`entry line must be 1-200 characters, got ${text.length}`);
  }
  if (/[\r\n\t]/.test(text)) {
    throw new Error("entry line must be a single line (no CR, LF or tab)");
  }
  checkNoControlChars(text);
}

// Where the grader points the program's output: MAKEFUN_OUTPUT_DIR when
// set, otherwise the competition's /output directory.
function resolveOutputDir(): string {
  const dir = process.env.MAKEFUN_OUTPUT_DIR;
  if (dir && dir.trim().length > 0) {
    return dir;
  }
  return "/output";
}

function main(): void {
  validateLine(LINE);
  const outDir = resolveOutputDir();
  mkdirSync(outDir, { recursive: true });
  const target = join(outDir, "entry.txt");
  writeFileSync(target, LINE, "utf8");
  const back = readFileSync(target, "utf8");
  if (back !== LINE) {
    throw new Error("read-back mismatch: entry.txt differs from the line");
  }
}

main();
