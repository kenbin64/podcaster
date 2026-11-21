# Makes a Pixar-style illustration for each section of each video with a LOCAL Stable Diffusion (Automatic1111 or
# Forge, the same server the studio's "Make picture" uses), so it costs nothing and nothing leaves the machine.
# Ken, 2026-11-21: "some pixar style illustrations".
#   1. YOU RUN: start the image server with the API on (webui-user.bat with COMMANDLINE_ARGS=--api), default port 7860
#   2. python make-illustrations.py [video folder name]      writes <video>/art-NN-name.png (1344 x 768)
# Every prompt names the same look so the series matches: soft 3D animated-film style, warm rim light, no text.
import base64, json, os, sys, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SD = os.environ.get('SD_URL', 'http://127.0.0.1:7860')
# The look is Ken's reference picture, art/factory-reference.webp (2026-11-21): a warm cartoon workshop, rounded friendly
# robots with glowing blue eyes, a human engineer in a plaid shirt, holographic screens, coloured cables, blueprints
# on the walls, tiny cheerful mascots, soft 3D animated-film shading.
STYLE = ('pixar style 3d animated film still, warm cartoon workshop, rounded friendly white robots with glowing blue '
         'eyes, a human engineer in a plaid shirt and jeans, holographic translucent screens, coloured cables, '
         'blueprints on the wall, soft studio lighting, warm rim light, expressive faces, clean composition, high '
         'detail, no text, no watermark')
FACTORY = ('wide shot of a verification factory: on the left robots feed inputs into a big friendly machine with gauges, '
           'in the middle the human engineer reads a printed checklist of green ticks coming out of the machine, '
           'on the right a robot stamps the approved output, a small robot dog carries a test sheet')
NEGATIVE = 'text, letters, watermark, logo, blurry, deformed, extra fingers, lowres, photo, realistic skin'

ART = {
    'ai-is-not-software': [
        ('01-recipe-vs-guesser', 'a tidy robot chef following a recipe card exactly on the left, and on the right an eager young intern at a desk guessing with a thought bubble full of question marks'),
        ('02-toll-road', 'a long road with six toll booths in a row, each with a cash register, and at the very end a single friendly gate with a green checkmark'),
        ('03-new-hire', 'a brilliant young new hire with glasses at a desk surrounded by stacks of books, confident expression, while a calm senior engineer reviews a page beside them'),
        ('04-two-games', 'a cheerful green crocodile character and a colourful 3D board game with pegs and cards on a wooden table, glowing laptop screen behind them'),
    ],
    'claude-in-vscode': [
        ('01-phone-vs-desk', 'split scene: a consultant on a telephone far away on the left, and on the right a helpful robot assistant sitting at a developer desk with a keyboard and two monitors'),
        ('02-the-map', 'a friendly robot assistant being handed a rolled paper map by a software engineer, folders and a readme document on the desk'),
        ('03-read-the-diff', 'an engineer reading a long printout with a magnifying glass while a small robot waits patiently beside the monitor showing green test results'),
        ('04-commit', 'a glowing save point crystal on a desk next to a keyboard, a small robot touching it, calm and safe atmosphere'),
    ],
    'the-standing-orders': [
        ('01-two-files', 'two glowing scrolls on a desk, one large one labelled with a house icon and one smaller with a folder icon, a robot assistant reading them at the start of its day'),
        ('02-edge-of-knowing', 'a small robot standing at the edge of a cliff of knowledge, looking out at fog, politely holding up a hand to say stop, calm and honest'),
        ('03-not-a-yes-man', 'a robot assistant shaking its head with a thoughtful expression while holding a page of test results, an engineer listening with interest'),
        ('04-twenty-lines', 'a short neat checklist pinned above a monitor, seven lines, a tiny robot saluting it at the start of a session'),
    ],
    'memory-over-mcp': [
        ('01-notebook', 'a robot assistant opening a beautiful leather notebook with tabbed index pages, warm desk lamp, instead of a brain a notebook'),
        ('02-the-gate', 'a small wooden gate in front of a library shelf, a robot librarian checking a stamped receipt before letting a note through'),
        ('03-right-first', 'a robot pulling exactly the right card from a card catalogue drawer on the first try, satisfied expression'),
        ('04-decisions-with-dates', 'a calendar on a wall with pins and notes connected by threads, a robot pinning a new dated note'),
    ],
    'directing-not-prompting': [
        ('01-director', 'a software engineer as a film director in a chair with a megaphone directing a robot assistant at a keyboard, one step at a time, clapperboard'),
        ('02-paste-the-output', 'a robot holding up a terminal printout of green and red test results for an engineer to read, both looking closely'),
        ('03-confidence', 'two identical robot faces side by side, both equally confident, one with a green check behind and one with a red cross behind, the engineer pointing to a test run instead'),
        ('04-debugging', 'a robot and an engineer looking at a single red bug under a glass dome on a desk, a failing test on the screen, calm detective mood'),
    ],
    'the-math-behind-ai': [
        ('01-tokens', 'a sentence made of colourful lego-like bricks on a table, a robot picking one brick up, each brick with a small number'),
        ('02-direction', 'a glowing city map on a desk where shops of the same kind cluster together, a robot measuring the distance between two points with a compass'),
        ('03-knobs', 'a giant wall of thousands of tiny radio knobs, a small robot turning one knob a hair while listening to a speaker with static clearing into music'),
        ('04-next-token', 'a robot at a conveyor belt choosing the next lego brick from a shelf of thousands, a glowing probability bar above each candidate brick'),
    ],
}


def generate(prompt, out):
    body = json.dumps({'prompt': STYLE + ', ' + prompt, 'negative_prompt': NEGATIVE, 'steps': 28, 'width': 1344, 'height': 768,
                       'cfg_scale': 6.5, 'sampler_name': 'DPM++ 2M', 'seed': -1}).encode('utf-8')
    req = urllib.request.Request(SD + '/sdapi/v1/txt2img', data=body, headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=600) as r:
        j = json.load(r)
    open(out, 'wb').write(base64.b64decode(j['images'][0]))


def main():
    try:
        urllib.request.urlopen(SD + '/sdapi/v1/sd-models', timeout=3)
    except Exception:
        raise SystemExit(f'no image server at {SD}. Start Automatic1111 or Forge with --api, then run this again.')
    only = sys.argv[1] if len(sys.argv) > 1 else None
    key = os.path.join(ROOT, 'art', 'factory-key-art.png')          # the series picture, used by every video
    if not os.path.exists(key):
        generate(FACTORY, key); print('made  ', key)
    for video, items in ART.items():
        if only and video != only:
            continue
        for name, prompt in items:
            out = os.path.join(ROOT, video, f'art-{name}.png')
            if os.path.exists(out):
                print('kept  ', out); continue
            generate(prompt, out); print('made  ', out)


main()
