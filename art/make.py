# Renders the game's pictures and saves them in img/ as WebP.
#   python3 art/make.py creatures [name ...]   every creature, or only the named ones
#   python3 art/make.py gear [name ...]        what you and your shadows carry, and the hunter with each blade
#   python3 art/make.py people [name ...]      who you talk to, from the waist up
#   python3 art/make.py map                    the map tiles, packed into one sheet
#   python3 art/make.py feet                   where each creature touches the ground (after drawing one again)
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
BLADES = 'needle foil eelglass thorn shard stage other'.split()
CARRIED = BLADES + 'kiln cairn flint barnacle moss door pack feather storm lure votive tally bell ember heart eye egg pearl sword spear lid glass cup'.split()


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
    named = lambda jobs: [j + ('%s-%d-%s' % j[:3],) for j in jobs]
    draw(named(jobs), only)
    draw(named([(k, f, 'fell', '720x480') for k in FAMILIES for f in range(3)] + [(k, f, 'pale-fell', '720x480') for k, f in PALE]), only, lying)


def gear(only):
    jobs = [(k, ('g-' + k, 0, 'wild', '640', 'gear-' + k)) for k in CARRIED]
    jobs += [(b, ('hunter', f, 'wild-' + b, '720', f'hunter-{f}-wild-{b}')) for f in range(3) for b in BLADES]
    draw([j for k, j in jobs if not only or k in only], None)


def lying(im):
    """A body on the floor: the dark under it is made smooth, and dies away before the picture ends."""
    px = np.asarray(im).astype(np.float32)
    floor = (px[..., :3].max(2) < 12) & (px[..., 3] < 250)
    bell = np.exp(-np.arange(-9, 10) ** 2 / 18.)
    row = lambda a: np.apply_along_axis(lambda r: np.convolve(r, bell, 'same'), 1, a)
    soft = lambda a: row(row(a).T).T
    dark = soft(px[..., 3] * floor) / np.maximum(soft(floor * 1.), .02)
    side = lambda n: np.clip(np.minimum(np.arange(n), np.arange(n)[::-1]) / 48, 0, 1)
    px[..., 3] = np.where(floor, dark * side(im.height)[:, None] * side(im.width)[None], px[..., 3])
    px[floor] *= (0, 0, 0, 1)
    return Image.fromarray(px.clip(0, 255).astype(np.uint8), 'RGBA')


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


def feet(only):
    """js/feet.js: where each creature touches the ground in its picture."""
    out = []
    for name in ['%s-%d' % (k, f) for k in FAMILIES + ['hunter'] for f in range(3)] + ['sovereign-0']:
        look = 'final' if name == 'sovereign-0' else 'wild'
        solid = np.asarray(Image.open(os.path.join(IMG, f'{name}-{look}.webp')).convert('RGBA'))[..., 3] > 240
        n = len(solid)
        low = np.where(solid.sum(1) > n * .006)[0][-1]
        at = np.where(solid[low - n // 5:low + 1].any(0))[0] / n * 100
        out.append(f"  '{name}': [{(at[0] + at[-1]) / 2:.0f}, {(at[-1] - at[0]) / 2:.0f}, {100 - (low + 1) / n * 100:.0f}],\n")
    with open(os.path.join(ROOT, 'js', 'feet.js'), 'w') as f:
        f.write('// Written by art/make.py: where each creature touches the ground in its picture, in percent:\n// the middle of its feet from the left, half their spread, and how far they are above the lower edge.\n')
        f.write(f"export const FEET = {{\n{''.join(out)}}};\n")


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


PLACES = 'title final flame thorn stone storm tide hall crypt lane registry throne chair vacant broken seated dawn chapel stage vault door'.split()
FRAME = (720, 1440)
# Who stands behind the hunter on the title picture, back row first:
# picture, centre and feet as shares of the frame, height in pixels, light left on it, mirrored or not.
ARMY = [('bat-2-shadow', .84, .30, 170, .7, True), ('stag-2-shadow', .15, .50, 330, .62, False), ('golem-2-shadow', .86, .505, 330, .62, True),
        ('duelist-2-shadow', .14, .575, 330, .9, False), ('hound-2-shadow', .87, .60, 270, .95, True), ('hunter-2-wild', .6, .645, 480, 1.12, False)]

# Who has come to kneel, if you sit down: the same, and all of them turned towards you.
COURT = [('crow-2-shadow', .17, .392, 105, .42, True), ('spider-2-shadow', .86, .395, 88, .42, False), ('golem-2-shadow', .945, .452, 200, .40, False), ('serpent-2-shadow', .055, .462, 180, .50, True),
         ('hound-2-shadow', .125, .553, 205, .62, True), ('stag-2-shadow', .885, .565, 285, .60, False)]


def figure(name, height, mirrored, light, close=False):
    """A creature picture scaled to a height, with where its middle and its feet are."""
    im = Image.open(os.path.join(IMG, name + '.webp')).convert('RGBA')
    im = ImageOps.mirror(im) if mirrored else im
    px = np.asarray(im).astype(float)
    solid = px[..., 3] > 240
    rows, cols = np.where(solid.sum(1) > 4)[0], np.where(solid.sum(0) > 4)[0]
    px[..., :3] = np.clip(px[..., :3] * light, 0, 255)
    side = lambda n: np.clip(np.minimum(np.arange(n), np.arange(n)[::-1]) / (n * .11), 0, 1) ** 1.5  # smoke fades out before the picture ends
    px[..., 3] *= np.where(solid, 1, side(px.shape[0])[:, None] * side(px.shape[1])[None])
    if close:  # its smoke stays near it
        near = np.asarray(Image.fromarray((solid * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(22))).astype(float) / 255
        px[..., 3] *= np.where(solid, 1, np.clip(near * 3.2, 0, 1) ** 1.4)
    k = height / (rows[-1] - rows[0])
    im = Image.fromarray(px.astype(np.uint8), 'RGBA').resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    return im, (cols[0] + cols[-1]) / 2 * k, rows[-1] * k


def stand(canvas, name, x, y, height, light, mirrored, wet=False):
    im, mid, feet = figure(name, height, mirrored, light, wet)
    if wet:  # on black water: the same again, upside down and dim, and lost after a while
        below = np.asarray(ImageOps.flip(im)).astype(float)
        below[..., 3] *= np.clip(1 - np.arange(im.height) / (im.height * .8), 0, 1)[:, None] * .34
        layer = Image.new('RGBA', canvas.size)
        layer.paste(Image.fromarray(below.astype(np.uint8), 'RGBA').filter(ImageFilter.GaussianBlur(1.6)), (round(x - mid), round(y - (im.height - feet))))
        canvas.alpha_composite(layer)
    dark = Image.new('L', canvas.size)
    if wet:
        height *= .6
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
        if k == 'seated':
            for who, x, y, tall, light, mirrored in COURT:
                stand(im, who, x * w, y * h, tall, light, mirrored, True)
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
    {'creatures': creatures, 'gear': gear, 'people': people, 'map': tiles, 'scenes': scenes, 'feet': feet}[what](rest)
