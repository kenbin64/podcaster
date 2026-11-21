# Cuts one picture into layers for the studio's living picture (picture-stage.js), once, on this machine.
# Ken, 2026-11-21: "one image at a time ... anything static like the background remains static with a slight
# parallax ... a series of still images that gives them motion ... software does it so it does not take up AI space;
# the AI just feeds it the parameters."
#
#   python cut-layers.py <picture> <out folder> --layer Natasha 0.07,0.05,0.40,0.80 --layer Puppy 0.36,0.30,0.62,0.80 ...
#     --layer NAME x0,y0,x1,y1   a character: the region (fractions of width and height) that holds it; the local
#                                background remover (rembg, U2-Net, no network) finds the figure inside it
#     --desk y                   everything below this fraction is the desk, a flat foreground layer
#
# Writes <out>/plate.png (the picture with the characters painted out by a soft blur, so a moving cut-out leaves no
# ghost of itself), <out>/<name>.png (RGBA cut-out, full frame size), <out>/desk.png, and <out>/stage.json, the layer
# list the studio loads: name, file, depth (0 far ... 1 near), pivot (where it rocks from), eyes (for the glow pulse).
import argparse, json, os
from PIL import Image, ImageFilter, ImageChops
from rembg import remove

ap = argparse.ArgumentParser()
ap.add_argument('picture'); ap.add_argument('out')
ap.add_argument('--layer', nargs=2, action='append', metavar=('NAME', 'REGION'), default=[])
ap.add_argument('--desk', type=float, default=0.0)
a = ap.parse_args()

src = Image.open(a.picture).convert('RGBA'); W, H = src.size
os.makedirs(a.out, exist_ok=True)
layers, holes = [], Image.new('L', (W, H), 0)

for name, region in a.layer:
    x0, y0, x1, y1 = [float(v) for v in region.split(',')]
    box = (int(x0 * W), int(y0 * H), int(x1 * W), int(y1 * H))
    crop = src.crop(box)
    cut = remove(crop)                                            # RGBA, background transparent
    alpha = cut.split()[3]
    # keep the mask inside the region and soften its edge a little
    alpha = alpha.filter(ImageFilter.GaussianBlur(1.2))
    cut.putalpha(alpha)
    full = Image.new('RGBA', (W, H), (0, 0, 0, 0)); full.paste(cut, box[:2])
    full.save(os.path.join(a.out, name.lower() + '.png'))
    hole = Image.new('L', (W, H), 0); hole.paste(alpha, box[:2]); holes = ImageChops.lighter(holes, hole)
    bbox = full.getbbox() or box
    cx = (bbox[0] + bbox[2]) / 2 / W; bottom = bbox[3] / H; top = bbox[1] / H
    layers.append({'name': name, 'file': name.lower() + '.png', 'kind': 'character', 'depth': 0.6,
                   'pivot': [round(cx, 4), round(bottom, 4)],                 # rocks from the base of the figure
                   'eyes': [round(cx, 4), round(top + (bottom - top) * 0.28, 4)],
                   'box': [round(v, 4) for v in (bbox[0] / W, bbox[1] / H, bbox[2] / W, bbox[3] / H)]})
    print(f'{name}: figure at {[round(v / (W if i % 2 == 0 else H), 3) for i, v in enumerate(bbox)]}')

# The plate: the picture with every figure painted out by a wide blur of its surroundings.
grown = holes.filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.GaussianBlur(6))
blurred = src.filter(ImageFilter.GaussianBlur(28))
plate = Image.composite(blurred, src, grown)
plate.convert('RGB').save(os.path.join(a.out, 'plate.png'))

if a.desk:
    desk = Image.new('RGBA', (W, H), (0, 0, 0, 0)); band = src.crop((0, int(a.desk * H), W, H)); desk.paste(band, (0, int(a.desk * H)))
    desk.save(os.path.join(a.out, 'desk.png'))
    layers.append({'name': 'desk', 'file': 'desk.png', 'kind': 'prop', 'depth': 1.0, 'pivot': [0.5, 1.0]})

stage = {'image': os.path.basename(a.picture), 'width': W, 'height': H, 'plate': 'plate.png', 'layers': layers}
json.dump(stage, open(os.path.join(a.out, 'stage.json'), 'w'), indent=1)
print('stage.json with', len(layers), 'layers ->', a.out)
