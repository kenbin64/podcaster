# Scans the Claude asset library against a video's script and says where a picture fits.
# Ken, 2026-11-21: "when you have a video you can scan the available images and see if it fits the script and add
# it accordingly." So: for every spoken line, score every picture by how many of its tags and title words the line
# uses; print the best fits; with --apply, copy the picture beside the script and put a {full | file} cue on the
# line (then run wire-cues.py and narrate-cast.py as usual).
#   python match-assets.py <video folder>            suggest
#   python match-assets.py <video folder> --apply    suggest and insert the cues
#   python match-assets.py --all                     suggest for every video in the series
import json, os, re, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
LIBRARY = r'C:\projects\claude-assets'
INDEX = json.load(open(os.path.join(LIBRARY, 'index.json'), encoding='utf-8'))
SPEAKER = re.compile(r'^(Natasha|William|Puppy):\s*')
STOP = set('the a an and or of to in on at for with by is it its that this these those as be are was were not no do does did you your we our i he she they them his her their from into than then so if but what which who how why when where there here one two three'.split())
MIN_SCORE = 3                                     # tag-word hits a line needs before a picture is suggested


def words(text):
    return [w for w in re.findall(r"[a-z0-9]+", text.lower()) if w not in STOP and len(w) > 2]


def stem(w):                                       # a loose stem so "guessing" meets "guess", "tokens" meets "token"
    return re.sub(r'(ing|ed|es|s|ers|er)$', '', w)[:6]


def asset_terms(rec):
    terms = set()
    for t in rec['tags']: terms.update(stem(w) for w in words(t.replace('-', ' ')))
    terms.update(stem(w) for w in words(rec['title']))
    return terms


def score(line_words, terms):
    hits = {stem(w) for w in line_words} & terms
    return len(hits), hits


def suggest(video, apply=False):
    path = os.path.join(ROOT, video, 'script.cuescript.txt')
    lines = open(path, encoding='utf-8').read().split('\n')
    already = set(re.findall(r'\{full \| ([^}|]+)', '\n'.join(lines)))
    # Pictures already inside this video's slides (make-slides.cjs embeds them by their art/ file name).
    decks = open(os.path.join(HERE, 'make-slides.cjs'), encoding='utf-8').read()
    block = re.search(r"'" + re.escape(video) + r"': \[(.*?)\n  \],", decks, re.S)
    in_deck = set(re.findall(r"image: '([^']+)'", block.group(1))) if block else set()
    already |= {os.path.basename(rec['file']) for rec in INDEX if os.path.basename(rec.get('original', '')) in in_deck}
    used, out, changed = set(), [], False
    for i, raw in enumerate(lines):
        m = SPEAKER.match(raw)
        if not m: continue
        spoken = re.sub(r'\{[^}]*\}|\[[^\]]*\]', '', raw[m.end():])
        lw = words(spoken)
        best = None
        for rec in INDEX:
            name = os.path.basename(rec['file'])
            if name in used or name in already or 'series-key-art' in rec['tags'] and video != 'ai-is-not-software': continue
            s, hits = score(lw, asset_terms(rec))
            if s >= MIN_SCORE and (best is None or s > best[0]): best = (s, rec, hits)
        if best:
            s, rec, hits = best
            name = os.path.basename(rec['file']); used.add(name)
            out.append(f"  line {i + 1} ({m.group(1)}): {rec['title']}  [{name}]  score {s}: {', '.join(sorted(hits))}\n      \"{spoken.strip()[:110]}\"")
            if apply:
                shutil.copy(os.path.join(LIBRARY, rec['file']), os.path.join(ROOT, video, name))
                lines[i] = f"{m.group(1)}: {{cleartext}} {{full | {name}}} " + raw[m.end():]
                changed = True
    print(f"{video}: {len(out)} suggestion(s)" + ("" if out else " (nothing scores high enough)"))
    print('\n'.join(out))
    if apply and changed:
        open(path, 'w', encoding='utf-8').write('\n'.join(lines))
        print(f"  cues inserted; now run: python wire-cues.py && python narrate-cast.py ../{video}")


args = sys.argv[1:]
if args[:1] == ['--all']:
    for v in sorted(d for d in os.listdir(ROOT) if os.path.isfile(os.path.join(ROOT, d, 'script.cuescript.txt'))): suggest(v)
else:
    suggest(os.path.basename(os.path.normpath(args[0])), apply='--apply' in args)
