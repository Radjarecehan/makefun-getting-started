#!/usr/bin/env python3
"""The Houseplant's Complaint, One Line.

Writes the single text a thirsty houseplant sends its owner after a
week without water to MAKEFUN_OUTPUT_DIR/entry.txt, with no trailing
newline, so the grader reads exactly one line.

The line is a deadpan accusation, not a plea: the owner watered the
succulents but forgot the fern, and the fern does the maths for them.
The strongest word lands last.
"""

import os
import sys

ENTRY = "You watered the succulents. I am a fern. Do the math."


def resolve_output_path() -> str:
    """Return the entry.txt path, creating the output dir if needed."""
    out_dir = os.environ.get("MAKEFUN_OUTPUT_DIR", "/output")
    os.makedirs(out_dir, exist_ok=True)
    return os.path.join(out_dir, "entry.txt")


def main() -> int:
    text = ENTRY
    if not 1 <= len(text) <= 140:
        print("entry length out of gate range", file=sys.stderr)
        return 1
    if text.strip() != text or "\n" in text or "\r" in text:
        print("entry must be a single non-blank line", file=sys.stderr)
        return 1
    if len(text.split()) > 20:
        print("entry must be at most 20 words", file=sys.stderr)
        return 1
    path = resolve_output_path()
    with open(path, "w", encoding="utf-8", newline="") as handle:
        handle.write(text)
    # Read it back and compare bytes: the grader runs the program twice
    # and the output must be identical every time, with no trailing newline.
    with open(path, "rb") as handle:
        written = handle.read()
    if written != text.encode("utf-8"):
        print("read-back mismatch", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
