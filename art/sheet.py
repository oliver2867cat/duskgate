"""Look at renders: sheet.py <raw folder> <out.png> <columns> [cell size] lays every .raw file out on a dark gate-lit background."""
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image


def load(path):
    data = Path(path).read_bytes()
    w, h = struct.unpack("<ii", data[:8])
    return Image.fromarray(np.frombuffer(data, np.uint8, offset=8).reshape(h, w, 4).copy(), "RGBA")


if __name__ == "__main__":
    folder, out, cols = Path(sys.argv[1]), sys.argv[2], int(sys.argv[3])
    files = sorted(folder.glob("*.raw"), key=lambda p: p.stat().st_mtime)
    cell = int(sys.argv[4]) if len(sys.argv) > 4 else load(files[0]).width
    rows = -(-len(files) // cols)
    yy, xx = np.mgrid[0:cell, 0:cell] / cell
    glow = np.exp(-(((xx - 0.5) / 0.42) ** 2 + ((yy - 0.55) / 0.5) ** 2))
    bg = np.stack([10 + 16 * glow, 12 + 20 * glow, 20 + 34 * glow, np.full_like(glow, 255)], -1).astype(np.uint8)
    sheet = Image.new("RGBA", (cols * cell, rows * cell))
    for i, f in enumerate(files):
        tile = Image.fromarray(bg, "RGBA")
        tile.alpha_composite(load(f).resize((cell, cell), Image.LANCZOS))
        sheet.paste(tile, (i % cols * cell, i // cols * cell))
    sheet.convert("RGB").save(out)
