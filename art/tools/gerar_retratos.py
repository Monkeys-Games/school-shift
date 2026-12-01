import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
ATLAS_DIR = ROOT / 'public' / 'assets' / 'atlases'
HEROES_JSON = ROOT / 'src' / 'data' / 'heroes.json'
HUD_ATLAS = 'hud'
ATLAS_NAME = 'retratos_alunos'
PREVIEW_PATH = ROOT / 'art' / 'preview' / 'retratos_alunos_hud.png'
PAINTED_DIR = ROOT / 'art' / 'source' / 'retratos'
PAINTED_CROPS = PAINTED_DIR / 'recortes.json'
PAINTED_EXTENSIONS = ('.png', '.jpg', '.jpeg', '.webp')

ERAS = ('passado', 'futuro')
PORTRAITS_PER_ROW = 8
SOURCE_FRAME = 'aluno_{id}_{era} 0.aseprite'
FRAME_SIZE = 64
BODY_AXIS_X = 31
HEAD_BAND = (22, 41)

PORTRAIT = {'crop': 48, 'top_margin': 2, 'upscale': 2, 'glow_y': 0.3}
THUMB = {'crop': 32, 'top_margin': 1, 'upscale': 1, 'glow_y': 0.35}
PORTRAIT_FRAME = (160, 96)
THUMB_SIZE = 32
PAINTED_COLORS = 48
DEFAULT_FACE_RATIO = 0.5

BACKGROUND = (27, 26, 33)
BACKGROUND_EDGE = (17, 16, 22)
GLOW_MIX = (0.22, 0.12)
GLOW_RADII = (0.36, 0.5)
FALLEN_DARKEN = 0.75

DISPLAY_SCALE = 0.5
PREVIEW_ZOOM = 6
PREVIEW_SLOT_FRAME = 'hud_slot_{era}_espera'
PREVIEW_SLOT_INNER = (3, 3, 16, 18)
PREVIEW_GAP = 4


def hex_to_rgb(value):
    value = value.lstrip('#')
    return tuple(int(value[i:i + 2], 16) for i in (0, 2, 4))


def mix(a, b, amount):
    return tuple(round(x + (y - x) * amount) for x, y in zip(a, b))


def load_heroes():
    heroes = json.loads(HEROES_JSON.read_text(encoding='utf-8'))
    return [(hero['id'], hex_to_rgb(hero['cor'])) for hero in heroes]


def atlas_frame(atlas_name, frame_name):
    atlas = json.loads((ATLAS_DIR / f'{atlas_name}.json').read_text(encoding='utf-8'))
    frames = atlas['frames']
    entry = frames[frame_name] if isinstance(frames, dict) else next(f for f in frames if f['filename'] == frame_name)
    rect = entry['frame']
    sheet = Image.open(ATLAS_DIR / f'{atlas_name}.png').convert('RGBA')
    return sheet.crop((rect['x'], rect['y'], rect['x'] + rect['w'], rect['y'] + rect['h']))


def source_frame(hero_id, era):
    return atlas_frame(f'aluno_{hero_id}_{era}', SOURCE_FRAME.format(id=hero_id, era=era))


def head_top(frame):
    alpha = frame.getchannel('A')
    for y in range(FRAME_SIZE):
        if any(alpha.getpixel((x, y)) > 0 for x in range(*HEAD_BAND)):
            return y
    raise ValueError('frame has no head pixels')


def backdrop(size, color, center_y):
    image = Image.new('RGBA', (size, size), BACKGROUND_EDGE + (255,))
    draw = ImageDraw.Draw(image)
    inset = max(1, size // 16)
    draw.rectangle((inset, inset, size - 1 - inset, size - 1 - inset), fill=BACKGROUND + (255,))
    center_x = size / 2
    for radius_ratio, amount in sorted(zip(GLOW_RADII, GLOW_MIX), reverse=True):
        radius = size * radius_ratio
        tone = mix(BACKGROUND, color, amount)
        draw.ellipse((center_x - radius, center_y - radius, center_x + radius, center_y + radius), fill=tone + (255,))
    return image


def bust(frame, color, spec):
    crop = spec['crop']
    top = max(0, head_top(frame) - spec['top_margin'])
    left = BODY_AXIS_X - crop // 2 + 1
    image = backdrop(crop, color, crop * spec['glow_y'])
    image.alpha_composite(frame.crop((left, top, left + crop, top + crop)))
    scale = spec['upscale']
    return image.resize((crop * scale, crop * scale), Image.NEAREST)


def fallen(image):
    gray = image.convert('L').point(lambda v: round(v * FALLEN_DARKEN))
    return Image.merge('RGBA', (gray, gray, gray, image.getchannel('A')))


def painted_source(key):
    for extension in PAINTED_EXTENSIONS:
        path = PAINTED_DIR / f'{key}{extension}'
        if path.exists():
            return Image.open(path).convert('RGB')
    return None


def painted_crops():
    if not PAINTED_CROPS.exists():
        return {}
    return json.loads(PAINTED_CROPS.read_text(encoding='utf-8'))


def default_face_box(image):
    side = round(image.height * DEFAULT_FACE_RATIO)
    return [(image.width - side) // 2, 0, side]


def center_crop_to_ratio(image, width, height):
    target = width / height
    if image.width / image.height > target:
        new_width = round(image.height * target)
        left = (image.width - new_width) // 2
        return image.crop((left, 0, left + new_width, image.height))
    new_height = round(image.width / target)
    return image.crop((0, 0, image.width, new_height))


def to_pixels(image, size):
    small = image.resize(size, Image.LANCZOS)
    return small.quantize(colors=PAINTED_COLORS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGBA')


def painted_frames(image, crop):
    x, y, side = crop.get('rosto') or default_face_box(image)
    portrait = to_pixels(center_crop_to_ratio(image, *PORTRAIT_FRAME), PORTRAIT_FRAME)
    thumb = to_pixels(image.crop((x, y, x + side, y + side)), (THUMB_SIZE, THUMB_SIZE))
    return portrait, thumb


def sprite_frames(hero_id, era, color):
    frame = source_frame(hero_id, era)
    bust_image = bust(frame, color, PORTRAIT)
    portrait = Image.new('RGBA', PORTRAIT_FRAME, BACKGROUND_EDGE + (255,))
    portrait.paste(bust_image, ((PORTRAIT_FRAME[0] - bust_image.width) // 2, (PORTRAIT_FRAME[1] - bust_image.height) // 2))
    return portrait, bust(frame, color, THUMB)


def build_frames(heroes):
    crops = painted_crops()
    frames = []
    painted = []
    for era in ERAS:
        for hero_id, color in heroes:
            key = f'{hero_id}_{era}'
            source = painted_source(key)
            if source is None:
                portrait, thumb = sprite_frames(hero_id, era, color)
            else:
                portrait, thumb = painted_frames(source, crops.get(key, {}))
                painted.append(key)
            frames.append((f'retrato_{key}', portrait))
            frames.append((f'miniatura_{key}', thumb))
            frames.append((f'miniatura_{key}_caido', fallen(thumb)))
    print(f'pintados: {", ".join(painted) or "nenhum"}', file=sys.stderr)
    return frames


def pack(frames):
    portraits = [f for f in frames if f[0].startswith('retrato_')]
    thumbs = [f for f in frames if not f[0].startswith('retrato_')]
    portrait_width, portrait_height = PORTRAIT_FRAME
    thumb_size = thumbs[0][1].width
    width = PORTRAITS_PER_ROW * portrait_width
    portraits_height = -(-len(portraits) // PORTRAITS_PER_ROW) * portrait_height
    per_row = width // thumb_size
    rows = -(-len(thumbs) // per_row)
    sheet = Image.new('RGBA', (width, portraits_height + rows * thumb_size), (0, 0, 0, 0))
    placed = []
    for index, (name, image) in enumerate(portraits):
        placed.append((name, (index % PORTRAITS_PER_ROW) * portrait_width, (index // PORTRAITS_PER_ROW) * portrait_height, image))
    for index, (name, image) in enumerate(thumbs):
        placed.append((name, (index % per_row) * thumb_size, portraits_height + (index // per_row) * thumb_size, image))
    for _, x, y, image in placed:
        sheet.paste(image, (x, y))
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
            'app': 'art/tools/gerar_retratos.py',
            'image': f'{ATLAS_NAME}.png',
            'format': 'RGBA8888',
            'size': {'w': sheet.width, 'h': sheet.height},
            'scale': '1',
        },
    }


def slot_with(slot, thumb):
    zoomed_slot = slot.resize((slot.width * PREVIEW_ZOOM, slot.height * PREVIEW_ZOOM), Image.NEAREST)
    shown = round(thumb.width * DISPLAY_SCALE * PREVIEW_ZOOM)
    inner_x, inner_y, inner_w, inner_h = PREVIEW_SLOT_INNER
    x = (inner_x + (inner_w - thumb.width * DISPLAY_SCALE) / 2) * PREVIEW_ZOOM
    y = (inner_y + (inner_h - thumb.height * DISPLAY_SCALE) / 2) * PREVIEW_ZOOM
    zoomed_slot.alpha_composite(thumb.resize((shown, shown), Image.NEAREST), (round(x), round(y)))
    return zoomed_slot


def hud_preview(frames):
    rows = []
    for era in ERAS:
        slot = atlas_frame(HUD_ATLAS, PREVIEW_SLOT_FRAME.format(era=era))
        rows.append((slot, [image for name, image in frames if name.startswith('miniatura_') and name.endswith(f'_{era}')]))
        rows.append((slot, [image for name, image in frames if name.endswith(f'_{era}_caido')]))
    slot = rows[0][0]
    cell_w = (slot.width + PREVIEW_GAP) * PREVIEW_ZOOM
    cell_h = (slot.height + PREVIEW_GAP) * PREVIEW_ZOOM
    gap = PREVIEW_GAP * PREVIEW_ZOOM
    canvas = Image.new('RGBA', (len(rows[0][1]) * cell_w + gap, len(rows) * cell_h + gap), (40, 52, 46, 255))
    for row, (row_slot, images) in enumerate(rows):
        for index, image in enumerate(images):
            canvas.alpha_composite(slot_with(row_slot, image), (gap + index * cell_w, gap + row * cell_h))
    return canvas


def main():
    frames = build_frames(load_heroes())
    sheet, placed = pack(frames)
    sheet.save(ATLAS_DIR / f'{ATLAS_NAME}.png')
    (ATLAS_DIR / f'{ATLAS_NAME}.json').write_text(json.dumps(atlas_json(sheet, placed), indent=1) + '\n', encoding='utf-8')
    hud_preview(frames).save(PREVIEW_PATH)
    print(f'{len(frames)} frames -> {ATLAS_NAME}.png ({sheet.width}x{sheet.height})', file=sys.stderr)


if __name__ == '__main__':
    main()
