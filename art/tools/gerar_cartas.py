import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
ATLAS_DIR = ROOT / 'public' / 'assets' / 'atlases'
ATLAS_NAME = 'cartas_buff'
PREVIEW_PATH = ROOT / 'art' / 'preview' / 'cartas_buff.png'
PAINTED_DIR = ROOT / 'art' / 'source' / 'cartas'
PAINTED_EXTENSIONS = ('.png', '.jpg', '.jpeg', '.webp')
BUFFS_JSON = ROOT / 'src' / 'data' / 'buffs.json'
CROPS_FILE = 'recortes.json'

FRAME_SIZE = 24
ICON_SIZE = 16
EMBLEM_SIZE = 32
ATLAS_MAX_WIDTH = 2048
PAINTED_CARD = (208, 300)
PAINTED_ART = (160, 208)
PAINTED_COLORS = 64
MEDALLION_SIZE = 36
MEDALLION_ZOOM = 1.0
MEDALLION_RING = (201, 139, 58)

OUTLINE = (11, 18, 14)
INNER_LINE = (9, 14, 11)
CARD_FILL = (22, 36, 29)
VILLAIN_FILL = (58, 20, 20)
BACK_FILL = (30, 58, 44)
CHALK = (216, 212, 200)
CHALK_DIM = (150, 160, 150)

BORDERS = {
    'comum': (242, 239, 230),
    'raro': (111, 168, 255),
    'epico': (181, 124, 255),
    'lendario': (242, 193, 78),
    'vilao': (217, 71, 63),
}
STUDDED = ('raro', 'epico', 'lendario', 'vilao')
DOUBLE_LINE = ('lendario',)

TAGS = {
    'bravura': ((217, 71, 63), 'triangulo'),
    'engenho': ((63, 127, 217), 'quadrado'),
    'astucia': ((79, 176, 109), 'losango'),
    'coracao': ((224, 122, 184), 'circulo'),
    'caos': ((138, 92, 214), 'xis'),
}

HIGHLIGHT_MIX = 0.4
SHADE_MIX = 0.45
PREVIEW_ZOOM = 4
PREVIEW_CARD = (52, 60)


def mix(a, b, amount):
    return tuple(round(x + (y - x) * amount) for x, y in zip(a, b))


def lighter(color):
    return mix(color, (255, 255, 255), HIGHLIGHT_MIX)


def darker(color):
    return mix(color, (0, 0, 0), SHADE_MIX)


def ring(draw, inset, size, color):
    draw.rectangle((inset, inset, size - 1 - inset, size - 1 - inset), outline=color + (255,))


def card_frame(border, fill, studded, double_line):
    size = FRAME_SIZE
    image = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.rectangle((1, 1, size - 2, size - 2), fill=fill + (255,))
    ring(draw, 0, size, OUTLINE)
    for inset in (1, 2):
        last = size - 1 - inset
        draw.line((inset, inset, last, inset), fill=lighter(border) + (255,))
        draw.line((inset, inset, inset, last), fill=lighter(border) + (255,))
        draw.line((inset, last, last, last), fill=darker(border) + (255,))
        draw.line((last, inset, last, last), fill=darker(border) + (255,))
    ring(draw, 3, size, INNER_LINE)
    if double_line:
        ring(draw, 4, size, darker(border))
    for corner in ((0, 0), (size - 1, 0), (0, size - 1), (size - 1, size - 1)):
        image.putpixel(corner, (0, 0, 0, 0))
    if studded:
        for x, y in ((1, 1), (size - 3, 1), (1, size - 3), (size - 3, size - 3)):
            draw.rectangle((x, y, x + 1, y + 1), fill=lighter(lighter(border)) + (255,))
    return image


def shape_mask(shape):
    size = ICON_SIZE
    mask = Image.new('L', (size, size), 0)
    draw = ImageDraw.Draw(mask)
    if shape == 'triangulo':
        draw.polygon([(7.5, 1), (14, 14), (1, 14)], fill=255)
    elif shape == 'quadrado':
        draw.rectangle((2, 2, 13, 13), fill=255)
    elif shape == 'losango':
        draw.polygon([(7.5, 0.5), (14.5, 7.5), (7.5, 14.5), (0.5, 7.5)], fill=255)
    elif shape == 'circulo':
        draw.ellipse((1, 1, 14, 14), fill=255)
    else:
        draw.line((3, 3, 12, 12), fill=255, width=4)
        draw.line((12, 3, 3, 12), fill=255, width=4)
    return mask


def shaded_icon(mask, color):
    size = mask.width
    image = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    filled = lambda x, y: 0 <= x < size and 0 <= y < size and mask.getpixel((x, y)) > 0
    for y in range(size):
        for x in range(size):
            if filled(x, y):
                tone = color
                if not filled(x, y - 1) or not filled(x - 1, y):
                    tone = lighter(color)
                elif not filled(x, y + 1) or not filled(x + 1, y):
                    tone = darker(color)
                image.putpixel((x, y), tone + (255,))
            elif any(filled(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                image.putpixel((x, y), OUTLINE + (255,))
    return image


def back_emblem():
    size = EMBLEM_SIZE
    image = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.ellipse((2, 2, size - 3, size - 3), outline=CHALK + (255,), width=2)
    center = size // 2
    for x, y in ((center, 6), (center, size - 7), (6, center), (size - 7, center)):
        draw.rectangle((x - 1, y - 1, x, y), fill=CHALK_DIM + (255,))
    draw.line((center, center, center, 9), fill=CHALK + (255,), width=2)
    draw.line((center, center, center + 6, center + 4), fill=CHALK + (255,), width=2)
    draw.rectangle((center - 2, center - 2, center + 1, center + 1), fill=lighter(CHALK) + (255,))
    return image


def painted_source(source_dir, key):
    for extension in PAINTED_EXTENSIONS:
        path = source_dir / f'{key}{extension}'
        if path.exists():
            return Image.open(path).convert('RGB')
    return None


def center_crop(image, width, height):
    target = width / height
    if image.width / image.height > target:
        new_width = round(image.height * target)
        left = (image.width - new_width) // 2
        return image.crop((left, 0, left + new_width, image.height))
    new_height = round(image.width / target)
    top = (image.height - new_height) // 2
    return image.crop((0, top, image.width, top + new_height))


def to_pixels(image, size, stretch=False):
    fitted = image if stretch else center_crop(image, *size)
    small = fitted.resize(size, Image.LANCZOS)
    return small.quantize(colors=PAINTED_COLORS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGBA')


def buff_ids():
    return [buff['id'] for buff in json.loads(BUFFS_JSON.read_text(encoding='utf-8'))]


def painted_crops(source_dir):
    path = source_dir / CROPS_FILE
    return json.loads(path.read_text(encoding='utf-8')) if path.exists() else {}


def painted_frames(source_dir):
    wanted = [(f'moldura_{rarity}', f'carta_{rarity}_arte', PAINTED_CARD) for rarity in BORDERS]
    wanted.append(('verso', 'carta_verso_arte', PAINTED_CARD))
    wanted += [(f'tag_{tag}', f'ilustra_tag_{tag}', PAINTED_ART) for tag in TAGS]
    wanted += [(f'buff_{buff_id}', f'ilustra_{buff_id}', PAINTED_ART) for buff_id in buff_ids()]
    crops = painted_crops(source_dir)
    frames = []
    for source_key, frame_name, size in wanted:
        source = painted_source(source_dir, source_key)
        if source is None:
            continue
        if source_key in crops:
            x, y, width, height = crops[source_key]
            source = source.crop((x, y, x + width, y + height))
        frames.append((frame_name, to_pixels(source, size, stretch=size == PAINTED_CARD)))
    return frames


def cropped_source(source_dir, key, crops):
    source = painted_source(source_dir, key)
    if source is None or key not in crops:
        return source
    x, y, width, height = crops[key]
    return source.crop((x, y, x + width, y + height))


def medallion(source):
    side = round(min(source.size) * MEDALLION_ZOOM)
    left = (source.width - side) // 2
    top = (source.height - side) // 2
    size = (MEDALLION_SIZE, MEDALLION_SIZE)
    art = to_pixels(source.crop((left, top, left + side, top + side)), size)
    mask = Image.new('L', size, 0)
    ImageDraw.Draw(mask).ellipse((1, 1, MEDALLION_SIZE - 2, MEDALLION_SIZE - 2), fill=255)
    image = Image.new('RGBA', size, (0, 0, 0, 0))
    image.paste(art, (0, 0), mask)
    draw = ImageDraw.Draw(image)
    draw.ellipse((0, 0, MEDALLION_SIZE - 1, MEDALLION_SIZE - 1), outline=OUTLINE + (255,), width=1)
    draw.ellipse((1, 1, MEDALLION_SIZE - 2, MEDALLION_SIZE - 2), outline=MEDALLION_RING + (255,), width=1)
    return image


def medallion_frames(source_dir):
    crops = painted_crops(source_dir)
    frames = []
    for tag in TAGS:
        source = cropped_source(source_dir, f'roleta_{tag}', crops) or cropped_source(source_dir, f'tag_{tag}', crops)
        if source is not None:
            frames.append((f'medalha_{tag}', medallion(source)))
    return frames


def build_frames(source_dir):
    frames = []
    for rarity, border in BORDERS.items():
        fill = VILLAIN_FILL if rarity == 'vilao' else CARD_FILL
        frames.append((f'carta_{rarity}', card_frame(border, fill, rarity in STUDDED, rarity in DOUBLE_LINE)))
    frames.append(('carta_verso', card_frame(CHALK, BACK_FILL, False, False)))
    frames.append(('carta_verso_emblema', back_emblem()))
    for tag, (color, shape) in TAGS.items():
        frames.append((f'tag_{tag}', shaded_icon(shape_mask(shape), color)))
    return frames + painted_frames(source_dir) + medallion_frames(source_dir)


def pack(frames):
    ordered = sorted(frames, key=lambda frame: frame[1].height, reverse=True)
    placed = []
    x = y = shelf_height = width = 0
    for name, image in ordered:
        if x + image.width > ATLAS_MAX_WIDTH:
            x, y, shelf_height = 0, y + shelf_height, 0
        placed.append((name, x, y, image))
        x += image.width
        width = max(width, x)
        shelf_height = max(shelf_height, image.height)
    sheet = Image.new('RGBA', (width, y + shelf_height), (0, 0, 0, 0))
    for _, px, py, image in placed:
        sheet.paste(image, (px, py))
    return sheet, placed


def atlas_json(sheet, placed):
    def entry(name, x, y, image):
        size = {'w': image.width, 'h': image.height}
        return {
            'filename': name,
            'frame': {'x': x, 'y': y, **size},
            'rotated': False,
            'trimmed': False,
            'spriteSourceSize': {'x': 0, 'y': 0, **size},
            'sourceSize': size,
            'duration': 1000,
        }

    return {
        'frames': [entry(*item) for item in placed],
        'meta': {
            'app': 'art/tools/gerar_cartas.py',
            'image': f'{ATLAS_NAME}.png',
            'format': 'RGBA8888',
            'size': {'w': sheet.width, 'h': sheet.height},
            'scale': '1',
        },
    }


def nine_slice(frame, width, height, corner):
    out = Image.new('RGBA', (width, height), (0, 0, 0, 0))
    size = frame.width
    middle = size - corner * 2
    columns = [(0, corner, 0, corner), (corner, middle, corner, width - corner * 2), (size - corner, corner, width - corner, corner)]
    rows = [(0, corner, 0, corner), (corner, middle, corner, height - corner * 2), (size - corner, corner, height - corner, corner)]
    for sx, sw, dx, dw in columns:
        for sy, sh, dy, dh in rows:
            piece = frame.crop((sx, sy, sx + sw, sy + sh)).resize((dw, dh), Image.NEAREST)
            out.paste(piece, (dx, dy))
    return out


def preview(frames):
    lookup = dict(frames)
    width, height = PREVIEW_CARD
    names = ['carta_verso', 'carta_comum', 'carta_raro', 'carta_epico', 'carta_lendario', 'carta_vilao']
    tags = list(TAGS)
    canvas = Image.new('RGBA', ((width + 6) * len(names) + 6, height + 12), (40, 52, 46, 255))
    for index, name in enumerate(names):
        card = nine_slice(lookup[name], width, height, 6)
        if name == 'carta_verso':
            emblem = lookup['carta_verso_emblema']
            card.alpha_composite(emblem, ((width - emblem.width) // 2, (height - emblem.height) // 2))
        else:
            card.alpha_composite(lookup[f'tag_{tags[index % len(tags)]}'], (width - 21, 5))
        canvas.alpha_composite(card, (6 + index * (width + 6), 6))
    return canvas.resize((canvas.width * PREVIEW_ZOOM, canvas.height * PREVIEW_ZOOM), Image.NEAREST)


def main():
    source_dir = Path(sys.argv[1]) if len(sys.argv) > 1 else PAINTED_DIR
    frames = build_frames(source_dir)
    painted = [name for name, _ in frames if name.endswith('_arte') or name.startswith('ilustra_')]
    print(f'pintados: {", ".join(painted) or "nenhum"}', file=sys.stderr)
    sheet, placed = pack(frames)
    sheet.save(ATLAS_DIR / f'{ATLAS_NAME}.png')
    (ATLAS_DIR / f'{ATLAS_NAME}.json').write_text(json.dumps(atlas_json(sheet, placed), indent=1) + '\n', encoding='utf-8')
    preview(frames).save(PREVIEW_PATH)
    print(f'{len(frames)} frames -> {ATLAS_NAME}.png ({sheet.width}x{sheet.height})', file=sys.stderr)


if __name__ == '__main__':
    main()
