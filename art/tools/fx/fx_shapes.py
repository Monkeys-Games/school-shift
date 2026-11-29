import math

from grid_kit import put


def disc(g, cx, cy, r, ch):
    for y in range(math.floor(cy - r), math.ceil(cy + r) + 1):
        for x in range(math.floor(cx - r), math.ceil(cx + r) + 1):
            if (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r:
                put(g, x, y, ch)


def ring(g, cx, cy, r, width, ch, keep=None):
    for y in range(math.floor(cy - r) - 1, math.ceil(cy + r) + 2):
        for x in range(math.floor(cx - r) - 1, math.ceil(cx + r) + 2):
            d = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
            if r - width < d <= r and (keep is None or keep(math.atan2(y + 0.5 - cy, x + 0.5 - cx))):
                put(g, x, y, ch)


def wedge(g, cx, cy, r_inner, r_outer, half_angle, ch, dash=None):
    for y in range(math.floor(cy - r_outer) - 1, math.ceil(cy + r_outer) + 2):
        for x in range(math.floor(cx - r_outer) - 1, math.ceil(cx + r_outer) + 2):
            dx, dy = x + 0.5 - cx, y + 0.5 - cy
            d = math.hypot(dx, dy)
            a = math.atan2(dy, dx)
            if r_inner < d <= r_outer and abs(a) <= half_angle and (dash is None or dash(d, a)):
                put(g, x, y, ch)


def line(g, x0, y0, x1, y1, ch):
    steps = max(abs(x1 - x0), abs(y1 - y0), 1)
    for i in range(int(steps) + 1):
        put(g, round(x0 + (x1 - x0) * i / steps), round(y0 + (y1 - y0) * i / steps), ch)


def rays(g, cx, cy, r0, r1, count, ch, offset=0.0):
    for k in range(count):
        a = offset + k * 2 * math.pi / count
        line(g, cx + math.cos(a) * r0, cy + math.sin(a) * r0, cx + math.cos(a) * r1, cy + math.sin(a) * r1, ch)


def dashed(period, on, phase=0):
    return lambda a: int(((a + math.pi) / (2 * math.pi)) * period + phase) % 2 < on
