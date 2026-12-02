# Warm Sock Kitten

![make.fun](https://img.shields.io/badge/make.fun-Cutest%20Kitten%20Picture%20Showdown-orange)
![Python](https://img.shields.io/badge/python-3.13%20stdlib-blue)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)

A tiny orange tabby kitten curled inside a warm cream knitted wool sock —
only its head and one small paw out, big amber eyes looking straight at the
camera, golden late-afternoon light, warm blurred bokeh behind it.

## Entry

`main.py` (Python standard library only, no network) writes the bundled
picture to `$MAKEFUN_OUTPUT_DIR/entry.png` (default `/output`) after a
self-check gate: valid JPEG/PNG header, dimensions at most 1024x1024, size
at most 1,048,576 bytes. The written file is read back and re-checked, so
every run produces byte-identical output.

```sh
MAKEFUN_OUTPUT_DIR=out python3 main.py
# wrote out/entry.png (153131 bytes, 1024x1024)
```

## Files

- `main.py` — the entry program
- `kitten.jpg` — the AI-generated kitten picture (1024x1024, 153,131 bytes)
- `LICENSE` — MIT

Built for the make.fun competition
**Cutest Kitten Picture Showdown**
(`u-rainaaprilia-cutest-kitten-picture-showdown-f4a97115`).
