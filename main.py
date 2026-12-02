"""Warm Sock Kitten — make.fun entry for Cutest Kitten Picture Showdown.

Writes one AI-generated kitten picture to $MAKEFUN_OUTPUT_DIR/entry.png
(default /output). Python standard library only; no network, no randomness,
no timestamps — the same bytes come out on every run.

The picture itself ships in this repository as kitten.jpg (a tiny orange
tabby curled inside a warm cream knitted wool sock, only its head and one
small paw out, big amber eyes on the camera, golden late-afternoon light).
This program copies it to the output path after a self-check gate:
valid JPEG/PNG header, dimensions at most 1024x1024, size at most
1,048,576 bytes — the competition gate. Anything failing the gate aborts
with a non-zero exit before any file is written, and the written file is
read back and re-checked, so the output is byte-identical on every run.
"""

import os
import struct
import sys

MAX_BYTES = 1_048_576
MAX_DIMENSION = 1024
ASSET_NAME = "kitten.jpg"
OUTPUT_NAME = "entry.png"


def asset_path():
    """Locate the bundled picture next to this file."""
    here = os.path.dirname(os.path.abspath(__file__))
    return os.path.join(here, ASSET_NAME)


def jpeg_dimensions(data):
    """Parse width/height out of a JPEG's first SOF marker (stdlib only)."""
    pos = 2  # skip the SOI marker
    while pos + 9 < len(data):
        if data[pos] != 0xFF:
            pos += 1
            continue
        marker = data[pos + 1]
        if marker in (0xC0, 0xC1, 0xC2):  # SOF0 / SOF1 / SOF2
            height, width = struct.unpack(">HH", data[pos + 5:pos + 9])
            return width, height
        if marker == 0xD9:  # EOI: no SOF found
            break
        if marker in (0xD8, 0x01) or 0xD0 <= marker <= 0xD7:
            pos += 2  # standalone markers carry no length field
            continue
        length = struct.unpack(">H", data[pos + 2:pos + 4])[0]
        pos += 2 + length
    raise SystemExit("gate failed: no SOF marker in JPEG")


def png_dimensions(data):
    """Parse width/height out of a PNG IHDR chunk (stdlib only)."""
    if len(data) < 24 or data[12:16] != b"IHDR":
        raise SystemExit("gate failed: PNG without IHDR")
    width, height = struct.unpack(">II", data[16:24])
    return width, height


def image_dimensions(data):
    """Return (width, height) for a JPEG or PNG byte string."""
    if data[0:2] == b"\xff\xd8":
        return jpeg_dimensions(data)
    if data[0:8] == b"\x89PNG\r\n\x1a\n":
        return png_dimensions(data)
    raise SystemExit("gate failed: not a JPEG or PNG image")


def read_asset(path):
    """Read the bundled picture bytes, failing loudly if it is missing."""
    try:
        with open(path, "rb") as handle:
            return handle.read()
    except OSError as exc:
        raise SystemExit("asset missing: %s (%s)" % (path, exc))


def main():
    output_dir = os.environ.get("MAKEFUN_OUTPUT_DIR") or "/output"
    data = read_asset(asset_path())

    # Gate 1: the bytes must be a whole JPEG or PNG; read its dimensions.
    if len(data) < 24:
        raise SystemExit("gate failed: asset too short to be an image")
    width, height = image_dimensions(data)

    # Gate 2: dimensions must fit the 1024x1024 competition cap.
    if width > MAX_DIMENSION or height > MAX_DIMENSION:
        raise SystemExit(
            "gate failed: image is %dx%d, over %dx%d"
            % (width, height, MAX_DIMENSION, MAX_DIMENSION)
        )

    # Gate 3: size must fit the 1 MiB competition cap.
    if len(data) > MAX_BYTES:
        raise SystemExit(
            "gate failed: asset is %d bytes, over %d" % (len(data), MAX_BYTES)
        )

    os.makedirs(output_dir, exist_ok=True)
    out_path = os.path.join(output_dir, OUTPUT_NAME)
    with open(out_path, "wb") as handle:
        handle.write(data)

    # Verify what actually landed on disk: read it back and re-run the
    # same gates, so a partial write or a wrong file can never pass
    # silently. The grader runs this program twice and compares bytes,
    # so the output must be exactly the bundled asset, every time.
    with open(out_path, "rb") as handle:
        written = handle.read()
    if written != data:
        raise SystemExit("gate failed: output differs from asset")
    out_width, out_height = image_dimensions(written)
    if (out_width, out_height) != (width, height) or len(written) > MAX_BYTES:
        raise SystemExit("gate failed: output failed re-check")

    print(
        "wrote %s (%d bytes, %dx%d)"
        % (out_path, len(written), out_width, out_height)
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
