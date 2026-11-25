from pixel_kit import put


def stamp(g, x0, y0, template):
    for dy, text in enumerate(template):
        for dx, ch in enumerate(text):
            if ch != '.':
                put(g, x0 + dx, y0 + dy, ch)


def turned_clockwise(template, turns):
    for _ in range(turns):
        template = [''.join(row[i] for row in reversed(template)) for i in range(len(template[0]))]
    return template


def stamp_turned(g, x0, y0, template, turns):
    center_x = x0 + len(template[0]) / 2
    center_y = y0 + len(template) / 2
    turned = turned_clockwise(template, turns)
    stamp(g, round(center_x - len(turned[0]) / 2), round(center_y - len(turned) / 2), turned)
