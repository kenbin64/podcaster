# Voices a two-presenter cast script hands-off, for the landscape recorder (record-wide.cjs).
#   python narrate-cast.py <video folder>        e.g. python narrate-cast.py ../ai-is-not-software
#
# Reads <video>/script.cuescript.txt ("{cast | Name | look | voice}" lines, then "Name: line" paragraphs) and builds
# <video>/render/:
#   render.cuescript.txt   the same script with "Name:" removed, {cast} lines dropped, and every {section} turned into
#                          a {transition | wipe} (the section's slide carries its title; a waiting card would talk over
#                          the narration)
#   clips/                 every slide and screenshot the script cues (copied from the video folder and its shots/)
#   video/audio/pNN.mp3    one file per paragraph in that presenter's voice, with the line's delivery note applied
#   video/timeline.json    when each word starts, so the recorder fires every cue on its word
# Delivery (Ken, 2026-11-21: "like YouTube influencers, not robotic"): the same note-to-rate-and-pitch table as
# desktop/voicecast.js, so the studio and this tool give the same read.
import asyncio, json, os, re, shutil, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'fasttrack-social', 'video'))
import voice_tls  # noqa: F401  (lets edge-tts trust the Windows certificate store)
import edge_tts

VIDEO = os.path.abspath(sys.argv[1])
RENDER = os.path.join(VIDEO, 'render')
LEAD_IN, GAP, TAIL = 800, 350, 10000     # ms before the first word; between paragraphs; hold on the credits while the music ends
TOKEN = re.compile(r'\{[^}]*\}|\[[^\]]*\]|[^\s{[]+')   # the studio's own tokenizer
BASELINE = ('+8%', '+0Hz')
DELIVERY = [
    (re.compile(r'snark|deadpan|dry'), ('+10%', '+14Hz')),      # the comic-relief dog: quick and yappy
    (re.compile(r'excited|intensity up|louder|build|faster|tempo up'), ('+14%', '+6Hz')),
    (re.compile(r'curious|wonder'), ('+6%', '+5Hz')),
    (re.compile(r'warm|smile|nod'), ('+4%', '-1Hz')),
    (re.compile(r'firm|serious'), ('+0%', '-3Hz')),
    (re.compile(r'slower|slow down|ease|calm|softer'), ('-4%', '-2Hz')),
]


def norm(w):
    return re.sub(r'[^a-z0-9]', '', w.lower())


def delivery(notes):
    for n in notes:
        for pat, d in DELIVERY:
            if pat.search(n.lower()):
                return d
    return BASELINE


CACHE_PATH = os.path.join(RENDER, 'voice-cache.json')      # voiced lines by hash of text, voice and delivery: a cue-only
CACHE = json.load(open(CACHE_PATH)) if os.path.exists(CACHE_PATH) else {}   # change re-renders without re-voicing


async def speak(text, voice, rate, pitch, path, tries=4):
    import hashlib
    key = hashlib.sha1(f'{voice}\n{rate}\n{pitch}\n{text}'.encode('utf-8')).hexdigest()
    hit = CACHE.get(key)
    if hit and os.path.exists(hit['file']):
        shutil.copy(hit['file'], path)
        return [tuple(w) for w in hit['words']]
    words = await speak_fresh(text, voice, rate, pitch, path, tries)
    keep = os.path.join(RENDER, 'voice-cache', key + '.mp3'); os.makedirs(os.path.dirname(keep), exist_ok=True); shutil.copy(path, keep)
    CACHE[key] = {'file': keep, 'words': words}
    json.dump(CACHE, open(CACHE_PATH, 'w'))
    return words


async def speak_fresh(text, voice, rate, pitch, path, tries=4):
    for attempt in range(tries):                # the service drops a request now and then; the same request then works
        try:
            c = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary='WordBoundary')
            audio, words = bytearray(), []
            async for ch in c.stream():
                if ch['type'] == 'audio':
                    audio += ch['data']
                elif ch['type'] == 'WordBoundary':
                    words.append((ch['text'], ch['offset'] / 1e4, (ch['offset'] + ch['duration']) / 1e4))
            if audio and words:
                open(path, 'wb').write(audio)
                return words
        except edge_tts.exceptions.NoAudioReceived:
            pass
        await asyncio.sleep(1.5 * (attempt + 1))
    raise SystemExit(f'no audio after {tries} tries: {voice} {rate} {pitch}: {text[:60]}')


def build_render_script(text):
    cast, out = {}, []
    for raw in text.split('\n'):
        line = raw.strip()
        c = re.match(r'^\{\s*cast\s*\|([^}]*)\}$', line, re.I)
        if c:
            name, _look, voice = [s.strip() for s in c.group(1).split('|')][:3]
            cast[name] = voice
            continue
        s = re.match(r'^\{section \| ([^}]*)\}$', line)
        if s:
            out.append('{transition | wipe}')
            continue
        m = re.match(r'^([A-Za-z]+):\s*(.*)$', line)
        if m and m.group(1) in cast:
            out.append('{voice | ' + cast[m.group(1)] + '} ' + m.group(2))
            continue
        out.append(line)
    return cast, '\n'.join(out)


def copy_media(render_script):
    clips = os.path.join(RENDER, 'clips')
    shutil.rmtree(clips, ignore_errors=True); os.makedirs(clips)
    missing = []
    for f in sorted(set(re.findall(r'\{(?:full|news|left|right|img) \| ([^}|]+?)\s*(?:\||\})', render_script))):
        f = f.strip()
        for src in (os.path.join(VIDEO, f), os.path.join(VIDEO, 'shots', f)):
            if os.path.isfile(src):
                shutil.copy(src, os.path.join(clips, f)); break
        else:
            missing.append(f)
    return missing


async def main():
    text = open(os.path.join(VIDEO, 'script.cuescript.txt'), encoding='utf-8').read()
    cast, render_script = build_render_script(text)
    os.makedirs(os.path.join(RENDER, 'video', 'audio'), exist_ok=True)
    for old in os.listdir(os.path.join(RENDER, 'video', 'audio')):
        os.remove(os.path.join(RENDER, 'video', 'audio', old))
    open(os.path.join(RENDER, 'render.cuescript.txt'), 'w', encoding='utf-8').write(render_script)
    missing = copy_media(render_script)
    # The living picture: a stage/ folder beside the script (stage.json, plate.png, one PNG per figure) goes into clips/
    # too, so the studio can load it with the rest and move the hosts while they talk.
    stage_dir = os.environ.get('STAGE_DIR') or os.path.join(VIDEO, 'stage')        # STAGE_DIR: try another stage folder
    if not os.path.isdir(stage_dir): stage_dir = os.path.join(os.path.dirname(VIDEO), 'art', 'sprites')  # the series stage: pose sheets, background, desk
    if os.path.isdir(stage_dir) and os.environ.get('STAGE', '1') != '0':
        for f in os.listdir(stage_dir):
            if f.endswith(('.json', '.png')): shutil.copy(os.path.join(stage_dir, f), os.path.join(RENDER, 'clips', f))
    paragraphs = [p for p in re.split(r'\n\s*\n', render_script) if p.strip()]
    t, k, events, clips, summary = LEAD_IN, 0, [], [], []
    for n, para in enumerate(paragraphs):
        tokens = TOKEN.findall(para)
        spoken = [w for w in tokens if not w.startswith(('{', '['))]
        if not spoken:
            continue
        m = re.search(r'\{\s*voice\s*\|\s*([^}]+?)\s*\}', para)
        voice = m.group(1) if m else list(cast.values())[0]
        rate, pitch = delivery([w[1:-1] for w in tokens if w.startswith('[')])
        name = f'p{n:02d}.mp3'
        words = await speak(' '.join(spoken), voice, rate, pitch, os.path.join(RENDER, 'video', 'audio', name))
        j = 0
        for w in spoken:                          # match the voice's words to the script's, in order
            while j < len(words) and norm(words[j][0]) == '':
                j += 1
            if j >= len(words) or norm(words[j][0]) != norm(w):
                raise SystemExit(f'paragraph {n} word "{w}" vs voice "{words[j][0] if j < len(words) else None}"')
            events.append({'k': k, 'word': round(t + words[j][1])})
            j += 1; k += 1
        who = next((n for n, v in cast.items() if v == voice), '')
        clips.append({'file': 'audio/' + name, 'start': round(t), 'end': round(t + words[-1][2]), 'voice': voice, 'who': who})
        summary.append(f'  p{n:02d} {t / 1000:5.1f} s  {voice.split("-")[2][:7]:7s} {rate:>4s} {" ".join(spoken)[:60]}')
        t += words[-1][2] + GAP
    events[0]['word'] = 0                          # the opening cues (music, title slide) fire at the very start
    total = t - GAP + TAIL
    json.dump({'totalMs': round(total), 'clips': clips, 'script': 'render.cuescript.txt', 'events': events},
              open(os.path.join(RENDER, 'video', 'timeline.json'), 'w'), indent=1)
    print(f'{os.path.basename(VIDEO)}: {k} words, {total / 1000:.1f} s, {len(clips)} paragraphs')
    print('\n'.join(summary))
    if missing:
        print('missing media (a labelled placeholder will show): ' + ', '.join(missing))

asyncio.run(main())
