import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Smoky Miso-Lime Noodles — one pack of instant noodles, seriously upgraded.
// Smoky miso depth, lime acid, chilli heat and butter richness, layered so
// the noodles still taste of themselves.
const ENTRY =
  "SMOKY MISO-LIME NOODLES - one pack, seriously upgraded. " +
  "Broth boost: 1 tbsp white miso, 1 tsp butter, 1 tsp chilli crisp, " +
  "juice of 1/2 lime, 1 tsp sesame oil. " +
  "Protein: 60 g firm tofu, cubed, pan-fried 2 min. " +
  "Vegetables: 20 g baby spinach; 1 spring onion, sliced. " +
  "Egg: 1 egg, boiled 6.5 min, halved. " +
  "Toppings: 1 tsp sesame seeds; 1 tsp fried shallots. " +
  "Cook: boil 500 ml water. Add noodles and seasoning; " +
  "cook 2.5 min on medium-high. Off the heat, stir in miso and butter " +
  "until melted. Add spinach, stir 20 sec until wilted. " +
  "Pour into a bowl; top with egg, tofu, onion, seeds, shallots. " +
  "Squeeze lime over; drizzle chilli crisp and sesame oil. " +
  "Variations: (1) Swap tofu for 60 g drained canned tuna, stirred in last. " +
  "(2) Swap lime for 1 tsp rice vinegar + 1/2 tsp sugar. " +
  "Tips: (1) Never cook noodles past 3 min - they drink the broth and go soggy. " +
  "(2) Melt miso off the heat so it stays fragrant. " +
  "(3) Eat at once: the yolk thickens the broth, so the last spoonful is richest.";

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Gate: the entry must be 1-1000 characters of UTF-8 text, not only whitespace,
// with no trailing newline. Returns the character count for logging.
function assertGate(text: string): number {
  const chars = [...text].length;
  if (chars < 1 || chars > 1000) {
    throw new Error(`entry length ${chars} chars is outside the 1-1000 gate`);
  }
  if (text.trim().length === 0) {
    throw new Error("entry is only whitespace");
  }
  if (text.endsWith("\n") || text.endsWith("\r")) {
    throw new Error("entry must not end with a trailing newline");
  }
  return chars;
}

const charCount = assertGate(ENTRY);

mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "entry.txt");
writeFileSync(outPath, ENTRY, "utf8");

// Read back and verify byte-exact: what we wrote is what the grader sees.
const roundTrip = readFileSync(outPath, "utf8");
if (roundTrip !== ENTRY) {
  throw new Error("read-back mismatch: entry.txt does not match the entry text");
}
const byteCount = Buffer.byteLength(roundTrip, "utf8");
console.log(`wrote ${outPath}: ${charCount} chars, ${byteCount} bytes`);
