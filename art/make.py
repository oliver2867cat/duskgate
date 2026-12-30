# Renders the game's pictures and saves them in img/ as WebP.
#   python3 art/make.py creatures [name ...]   every creature, or only the named ones
#   python3 art/make.py people [name ...]      who you talk to, from the waist up
#   python3 art/make.py map                    the map tiles, packed into one sheet
#   python3 art/make.py scenes [name ...]      battle backdrops, the rooms of the story and the title picture
# Pictures that already exist are skipped, so delete one to have it drawn again.
# ART_WORK sets the working folder, ART_THREADS how many cores to use.
import os
import struct
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK = os.path.abspath(os.environ.get('ART_WORK', os.path.join(ROOT, 'art', 'work')))
IMG = os.path.join(ROOT, 'img')
FAMILIES = 'hound candle kiln briar spider stag golem bat boar crow duelist jelly crab angler serpent'.split()
CROWNS = 'flame thorn stone storm tide final'.split()
PALE = [('golem', 2), ('jelly', 2), ('spider', 2), ('candle', 1), ('briar', 1), ('golem', 1), ('duelist', 1), ('angler', 1)]  # bosses of the story and their company
CAST = 'hask maud pell tamsin man'.split()


def tool(name):
    """Compiles art/<name>.cpp if it changed, and returns the program's path."""
    out = os.path.join(WORK, name)
    src = [os.path.join(at, f) for part in ('', 'people', 'rooms') for at in [os.path.join(ROOT, 'art', part)] for f in os.listdir(at) if f.endswith(('.h', '.cpp'))]
    if not os.path.exists(out) or os.path.getmtime(out) < max(map(os.path.getmtime, src)):
        subprocess.run(['g++', '-std=c++17', '-O3', '-march=native', '-ffast-math', '-pthread', '-Wno-narrowing',
                        os.path.join(ROOT, 'art', name + '.cpp'), '-o', out], check=True)
    return out


def load(path):
    with open(path, 'rb') as f:
        data = f.read()
    w, h = struct.unpack('<ii', data[:8])
    return Image.frombytes('RGBA', (w, h), data[8:8 + w * h * 4])


def draw(jobs, only, finish=lambda im: im):
    """Each job is a figure, its form, how it is lit, the size of the picture and the name it is saved under."""
    jobs = [j for j in jobs if (not only or j[0] in only) and not os.path.exists(os.path.join(IMG, j[4] + '.webp'))]
    render = tool('render')
    for i, (k, f, look, size, name) in enumerate(jobs):
        subprocess.run([render, WORK, size, '3', '1', f'{k}:{f}:{look}'], check=True, stdout=subprocess.DEVNULL)
        raw = os.path.join(WORK, f'{k}-{f}-{look}.raw')
        finish(load(raw)).save(os.path.join(IMG, name + '.webp'), quality=80, alpha_quality=88, method=6)
        os.remove(raw)
        print(f'{i + 1}/{len(jobs)} {name}', flush=True)


def creatures(only):
    jobs = [(k, f, 'wild', '720') for k in FAMILIES for f in range(3)] + [('hunter', f, look, '720') for look in ('wild', 'shadow') for f in range(3)]
    jobs += [('sovereign', 0, c, '720') for c in CROWNS] + [(k, f, 'shadow', '640') for k in FAMILIES for f in range(3)] + [(k, f, 'pale', '720') for k, f in PALE]
    draw([j + ('%s-%d-%s' % j[:3],) for j in jobs], only)


def people(only):
    """Busts. Whatever reaches the side of the picture fades out there, and smoke does so sooner."""
    def soft(im):
        px = np.asarray(im).astype(float)
        side = lambda n, part, k=1: np.clip(np.minimum(np.arange(n), np.arange(n)[::-1]) / (n * part), 0, 1) ** k
        solid = np.clip((px[..., 3] - 238) / 17, 0, 1) ** 3  # thick smoke is nearly solid, and must not keep an outline of its own
        px[..., 3] *= (solid + (1 - solid) * side(px.shape[1], .13, 1.5)[None]) * side(px.shape[1], .05)[None]
        return Image.fromarray(px.astype(np.uint8), 'RGBA')
    bust = '640x800'
    draw([(k, 0, 'wild', bust, 'who-' + k) for k in CAST] + [('shade', f, 'shadow', bust, f'who-shade-{f}') for f in range(3)] + [('king', 0, 'final', bust, 'who-king')], only, soft)


def tiles(only):
    """Every tile goes into one sheet, and js/atlas.js says which is where."""
    work = os.path.join(WORK, 'map-parts')
    os.makedirs(work, exist_ok=True)
    subprocess.run([tool('tiles'), work, '3'], check=True, stdout=subprocess.DEVNULL)
    names = sorted((f[:-4] for f in os.listdir(work) if f.endswith('.raw')))
    across, (w, h) = 11, load(os.path.join(work, names[0] + '.raw')).size
    sheet = Image.new('RGBA', (across * w, -(-len(names) // across) * h))
    for i, n in enumerate(names):
        sheet.paste(load(os.path.join(work, n + '.raw')), (i % across * w, i // across * h))
    sheet.save(os.path.join(IMG, 'map.webp'), quality=84, alpha_quality=90, method=6)
    with open(os.path.join(ROOT, 'js', 'atlas.js'), 'w') as f:
        f.write('// Written by art/make.py: where each tile sits in img/map.webp.\n')
        f.write(f"export const CELL_W = {w}, CELL_H = {h}, ACROSS = {across};\nexport const TILES = {names};\n")


PLACES = 'title final flame thorn stone storm tide hall crypt lane registry throne dawn chapel stage vault door'.split()
FRAME = (720, 1440)
# Who stands behind the hunter on the title picture, back row first:
# picture, centre and feet as shares of the frame, height in pixels, light left on it, mirrored or not.
ARMY = [('bat-2-shadow', .84, .30, 170, .7, True), ('stag-2-shadow', .15, .50, 330, .62, False), ('golem-2-shadow', .86, .505, 330, .62, True),
        ('duelist-2-shadow', .14, .575, 330, .9, False), ('hound-2-shadow', .87, .60, 270, .95, True), ('hunter-2-wild', .6, .645, 480, 1.12, False)]


def figure(name, height, mirrored, light):
    """A creature picture scaled to a height, with where its middle and its feet are."""
    im = Image.open(os.path.join(IMG, name + '.webp')).convert('RGBA')
    im = ImageOps.mirror(im) if mirrored else im
    px = np.asarray(im).astype(float)
    solid = px[..., 3] > 240
    rows, cols = np.where(solid.sum(1) > 4)[0], np.where(solid.sum(0) > 4)[0]
    px[..., :3] = np.clip(px[..., :3] * light, 0, 255)
    side = lambda n: np.clip(np.minimum(np.arange(n), np.arange(n)[::-1]) / (n * .11), 0, 1) ** 1.5  # smoke fades out before the picture ends
    px[..., 3] *= np.where(solid, 1, side(px.shape[0])[:, None] * side(px.shape[1])[None])
    k = height / (rows[-1] - rows[0])
    im = Image.fromarray(px.astype(np.uint8), 'RGBA').resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    return im, (cols[0] + cols[-1]) / 2 * k, rows[-1] * k


def stand(canvas, name, x, y, height, light, mirrored):
    im, mid, feet = figure(name, height, mirrored, light)
    dark = Image.new('L', canvas.size)
    ImageDraw.Draw(dark).ellipse((x - height * .34, y - height * .05, x + height * .34, y + height * .06), fill=190)
    canvas.paste((2, 4, 9, 255), (0, 0), dark.filter(ImageFilter.GaussianBlur(height * .035)))
    layer = Image.new('RGBA', canvas.size)
    layer.paste(im, (round(x - mid), round(y - feet)))
    canvas.alpha_composite(layer)


def scenes(only):
    """Dungeon backdrops, the title picture, and the app icons cut from it."""
    work, (w, h) = os.path.join(WORK, 'places-raw'), FRAME
    os.makedirs(work, exist_ok=True)
    for k in only or PLACES:
        name, raw = 'title' if k == 'title' else 'place-' + k, os.path.join(work, k + '.raw')
        if os.path.exists(os.path.join(IMG, name + '.webp')):
            continue
        if not os.path.exists(raw):
            subprocess.run([tool('places'), work, str(w), str(h), '3', k], check=True, stdout=subprocess.DEVNULL)
        im = load(raw)
        if k == 'title':
            gate = im.copy()
            for who, x, y, tall, light, mirrored in ARMY:
                stand(im, who, x * w, y * h, tall, light, mirrored)
            os.makedirs(os.path.join(ROOT, 'icons'), exist_ok=True)
            icon = gate.crop((w // 2 - 300, 28, w // 2 + 300, 628)).resize((512, 512), Image.LANCZOS)
            stand(icon, 'hunter-2-wild', 262, 860, 700, 1.15, False)
            for size in (512, 192, 180):  # iPhones use the 180 one
                icon.convert('RGB').resize((size, size), Image.LANCZOS).save(os.path.join(ROOT, 'icons', f'icon-{size}.png'), optimize=True)
        im.convert('RGB').save(os.path.join(IMG, name + '.webp'), quality=80 if k == 'title' else 74, method=6)
        print(name, flush=True)


if __name__ == '__main__':
    os.makedirs(WORK, exist_ok=True)
    os.makedirs(IMG, exist_ok=True)
    what, rest = sys.argv[1], sys.argv[2:]
    {'creatures': creatures, 'people': people, 'map': tiles, 'scenes': scenes}[what](rest)
