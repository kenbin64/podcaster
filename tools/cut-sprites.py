# Cuts a character sprite sheet (a grid of poses in one picture) into one RGBA sprite per pose, aligned to a shared
# anchor so the poses can be swapped in place without the figure jumping. Local (rembg), no network.
# Ken, 2026-11-21: "we may need to create sprite sheets for animation to get what I need."
#
#   python cut-sprites.py <sheet.png> <out folder> --name Natasha --cols 3 --rows 2 --poses neutral,talk1,talk2,listen,nod,laugh
#
# Writes <out>/<name>-<pose>.png (all the same size, the figure's base centred on the same point) and <out>/sprites.json:
#   {"name", "size": [w, h], "anchor": [x, y] (the base centre, pixels), "poses": {"neutral": "natasha-neutral.png", ...}}
# picture-stage.js reads sprites.json next to stage.json and swaps poses on the beats of speech.
import argparse, json, os
from PIL import Image, ImageFilter
from rembg import remove

ap = argparse.ArgumentParser()
ap.add_argument('sheet'); ap.add_argument('out')
ap.add_argument('--name', required=True); ap.add_argument('--cols', type=int, default=3); ap.add_argument('--rows', type=int, default=2)
ap.add_argument('--poses', required=True, help='comma list, reading order')
a = ap.parse_args()

sheet = Image.open(a.sheet).convert('RGBA'); W, H = sheet.size
cw, ch = W // a.cols, H // a.rows
poses = a.poses.split(',')
assert len(poses) == a.cols * a.rows, 'one pose name per cell'
os.makedirs(a.out, exist_ok=True)

cut = {}
for i, pose in enumerate(poses):
    c, r = i % a.cols, i // a.cols
    cell = sheet.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch))
    rgba = remove(cell)
    alpha = rgba.split()[3].filter(ImageFilter.GaussianBlur(0.8)); rgba.putalpha(alpha)
    bbox = rgba.getbbox()
    cut[pose] = (rgba, bbox)
    print(f'{pose}: figure {bbox} in a {cw}x{ch} cell')

# A shared canvas, each pose placed so its BODY lands on the same anchor (Ken, 2026-11-21: "make sure their general
# position does not change, so there is no jerk"). The anchor column is the median x of the opaque pixels in the
# lowest fifth of the figure (the torso or the paws), which an arm held out does not move; the anchor row is the base.
def body_x(rgba, b):
    # The anchor column is the centre of the FACE: the dark glossy visor every host has (pixels darker than 60 with
    # solid alpha), which the eye tracks; a raised arm or a tilted body never moves it. Falls back to the base column.
    px = rgba.load(); x0, y0, x1, y1 = b
    face = [x for y in range(y0, y1) for x in range(x0, x1) if px[x, y][3] > 128 and max(px[x, y][:3]) < 60]
    if len(face) > 200:
        face.sort(); return face[len(face) // 2]
    al = rgba.split()[3]; top = y1 - max(4, (y1 - y0) // 5)
    xs = sorted(x for y in range(top, y1) for x in range(x0, x1) if al.getpixel((x, y)) > 128)
    return xs[len(xs) // 2] if xs else (x0 + x1) // 2

maxw = max(b[2] - b[0] for _, b in cut.values()); maxh = max(b[3] - b[1] for _, b in cut.values())
size = (int(maxw * 1.3) + 2, int(maxh * 1.05) + 2); anchor = (size[0] // 2, size[1] - 1)
out = {}
for pose, (rgba, b) in cut.items():
    fig = rgba.crop(b); fw, fh = fig.size; bx = body_x(rgba, b) - b[0]
    canvas = Image.new('RGBA', size, (0, 0, 0, 0))
    canvas.paste(fig, (anchor[0] - bx, anchor[1] - fh), fig)
    fn = f'{a.name.lower()}-{pose}.png'; canvas.save(os.path.join(a.out, fn)); out[pose] = fn
    print(f'  {pose}: body column at {bx} of {fw}')

json.dump({'name': a.name, 'size': list(size), 'anchor': list(anchor), 'poses': out},
          open(os.path.join(a.out, f'{a.name.lower()}-sprites.json'), 'w'), indent=1)
print(f'{len(out)} poses -> {a.out}, canvas {size}, anchor {anchor}')
