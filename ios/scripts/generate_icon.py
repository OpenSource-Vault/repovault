"""Generate an opaque 1024px icon in the existing RepoVault sage/graph style."""
from pathlib import Path
import math
import struct
import zlib

N = 1024
BG = (232, 239, 237)
PANEL = (248, 250, 249)
INK = (39, 60, 56)

def rounded(x, y, left, top, right, bottom, radius):
    dx = max(left + radius - x, 0, x - (right - radius))
    dy = max(top + radius - y, 0, y - (bottom - radius))
    return dx * dx + dy * dy <= radius * radius and left <= x <= right and top <= y <= bottom

def distance(x, y, a, b):
    ax, ay = a
    bx, by = b
    vx, vy = bx - ax, by - ay
    t = max(0, min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy)))
    return (x - ax - t * vx) ** 2 + (y - ay - t * vy) ** 2

def pixel(x, y):
    if not rounded(x, y, 118, 118, 906, 906, 168):
        return BG
    nodes = ((392, 328), (392, 660), (642, 420))
    edges = ((nodes[0], nodes[1]), (nodes[1], (642, 660)), ((642, 660), nodes[2]))
    color = INK if any(distance(x, y, a, b) <= 28**2 for a, b in edges) else PANEL
    for nx, ny in nodes:
        d = (x - nx) ** 2 + (y - ny) ** 2
        if d <= 61**2:
            return PANEL if d < 32**2 else INK
    return color

def chunk(tag, payload):
    return struct.pack(">I", len(payload)) + tag + payload + struct.pack(">I", zlib.crc32(tag + payload))

rows = bytearray()
for y in range(N):
    rows.append(0)
    for x in range(N):
        rows.extend(pixel(x + 0.5, y + 0.5))
png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", N, N, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(bytes(rows), 9)) + chunk(b"IEND", b"")
target = Path(__file__).resolve().parents[1] / "RepoVault/Assets.xcassets/AppIcon.appiconset/AppIcon.png"
target.write_bytes(png)
print("Generated opaque RepoVault AppIcon:", target.name)
