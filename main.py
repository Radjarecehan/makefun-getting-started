"""Midnight Hot-Honey Butter Toast — make.fun entry.

Writes one toast recipe to <MAKEFUN_OUTPUT_DIR>/entry.txt (default /output)
with no trailing newline. Standard library only.

Verified: 407 characters / 409 bytes (the em-dash is 3 bytes in UTF-8),
74 words, one slice of sourdough + 4 pantry ingredients, 5 minutes.
"""

import os

RECIPE = (
    "Midnight Hot-Honey Butter Toast: one thick slice of sourdough, "
    "toasted golden at the edges. Spread 1 tbsp salted butter so it melts "
    "into the crumb, drizzle 1 tsp honey, scatter a pinch of flaky sea "
    "salt and a pinch of chilli flakes. The butter turns silky, the honey "
    "warm and runny, the salt cracks against the sweet heat. Five minutes, "
    "one pan, no skill needed \u2014 eat it standing in the kitchen, "
    "still warm."
)


def resolve_output_path() -> str:
    """Return the entry.txt path honouring MAKEFUN_OUTPUT_DIR."""
    out_dir = os.environ.get("MAKEFUN_OUTPUT_DIR", "/output")
    os.makedirs(out_dir, exist_ok=True)
    return os.path.join(out_dir, "entry.txt")


def main() -> None:
    text = RECIPE
    # Gate guard: 1-600 characters, one flowing text, not whitespace only.
    if not (1 <= len(text) <= 600):
        raise SystemExit(f"entry length {len(text)} outside 1-600 characters")
    if "\n" in text or "\r" in text:
        raise SystemExit("entry must not contain line breaks")
    if not text.strip():
        raise SystemExit("entry is whitespace only")
    path = resolve_output_path()
    with open(path, "w", encoding="utf-8", newline="") as f:
        f.write(text)
    # Read-back self-check: byte-exact, no trailing newline, ends on ".".
    with open(path, "rb") as f:
        raw = f.read()
    if raw != text.encode("utf-8"):
        raise SystemExit("read-back mismatch: entry.txt is not byte-exact")
    if not raw.endswith(b"."):
        raise SystemExit("read-back mismatch: entry.txt does not end on '.'")
    print(f"wrote {path} ({len(raw)} bytes, {len(text)} chars)")


if __name__ == "__main__":
    main()
