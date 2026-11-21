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

# A shared canvas: wide and tall enough for every pose, each pose placed so its base centre lands on the same anchor.
# The base is the bottom of the figure (it sits at a desk, so the bottom edge is where it meets the desk line).
maxw = max(b[2] - b[0] for _, b in cut.values()); maxh = max(b[3] - b[1] for _, b in cut.values())
size = (int(maxw * 1.1) + 2, int(maxh * 1.05) + 2); anchor = (size[0] // 2, size[1] - 1)
out = {}
for pose, (rgba, b) in cut.items():
    fig = rgba.crop(b); fw, fh = fig.size
    canvas = Image.new('RGBA', size, (0, 0, 0, 0))
    canvas.paste(fig, (anchor[0] - fw // 2, anchor[1] - fh), fig)
    fn = f'{a.name.lower()}-{pose}.png'; canvas.save(os.path.join(a.out, fn)); out[pose] = fn

json.dump({'name': a.name, 'size': list(size), 'anchor': list(anchor), 'poses': out},
          open(os.path.join(a.out, f'{a.name.lower()}-sprites.json'), 'w'), indent=1)
print(f'{len(out)} poses -> {a.out}, canvas {size}, anchor {anchor}')
