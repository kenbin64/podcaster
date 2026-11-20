# Speaks a project's cue script, paragraph by paragraph, and records the moment each spoken word begins, so the
# recorder can advance the teleprompter and fire every cue on its word, the way the studio follows a live reader.
#   python narrate.py [project folder] [voice] [rate]
#     project folder  holds one *.cuescript.txt; default: the FastTrack ad (this script's parent folder)
#     voice           the default voice; default en-AU-WilliamMultilingualNeural. People like the Australian voice.
#   A paragraph (lines separated by a blank line) may start with {voice | natasha} or {voice | william} (or a full
#   voice name) to be spoken by that voice; the studio ignores that cue. Each paragraph becomes its own file,
#   video/audio/pNN.mp3, so a 3D character can lip-sync to exactly the sound the video plays.
#   writes <project>/video/audio/pNN.mp3 and <project>/video/timeline.json
import asyncio, glob, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import voice_tls  # noqa: F401  (lets edge-tts trust the Windows certificate store)
import edge_tts

PROJ = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
VOICE = sys.argv[2] if len(sys.argv) > 2 else 'en-AU-WilliamMultilingualNeural'
RATE = sys.argv[3] if len(sys.argv) > 3 else '+6%'
VOICES = {'william': 'en-AU-WilliamMultilingualNeural', 'natasha': 'en-AU-NatashaNeural'}
LEAD_IN, GAP = 600, 250          # ms of music and picture first; ms between paragraphs
OUT = os.path.join(PROJ, 'video')
TOKEN = re.compile(r'\{[^}]*\}|\[[^\]]*\]|[^\s{[]+')   # the studio's own tokenizer


def norm(w):
    return re.sub(r'[^a-z0-9]', '', w.lower())


async def speak(text, voice, path):
    c = edge_tts.Communicate(text, voice, rate=RATE, boundary='WordBoundary')
    audio, words = bytearray(), []
    async for ch in c.stream():
        if ch['type'] == 'audio':
            audio += ch['data']
        elif ch['type'] == 'WordBoundary':
            words.append((ch['text'], ch['offset'] / 1e4, (ch['offset'] + ch['duration']) / 1e4))
    open(path, 'wb').write(audio)
    return words


async def main():
    script = [f for f in glob.glob(os.path.join(PROJ, '*.cuescript.txt')) if '.prev.' not in f][0]
    paragraphs = [p for p in re.split(r'\n\s*\n', open(script, encoding='utf-8').read()) if p.strip()]
    os.makedirs(os.path.join(OUT, 'audio'), exist_ok=True)
    for old in glob.glob(os.path.join(OUT, 'audio', 'p*.mp3')):
        os.remove(old)
    t, k, events, clips, summary = LEAD_IN, 0, [], [], []
    for n, para in enumerate(paragraphs):
        tokens = TOKEN.findall(para)
        spoken = [w for w in tokens if not w.startswith(('{', '['))]
        if not spoken:
            continue
        m = re.search(r'\{\s*voice\s*\|\s*([^}]+?)\s*\}', para, re.I)
        voice = VOICES.get(m.group(1).lower(), m.group(1)) if m else VOICE
        name = f'p{n:02d}.mp3'
        words = await speak(' '.join(spoken), voice, os.path.join(OUT, 'audio', name))
        j = 0
        for w in spoken:                         # match the voice's words to the script's, in order
            while j < len(words) and norm(words[j][0]) == '':
                j += 1
            if j >= len(words) or norm(words[j][0]) != norm(w):
                raise SystemExit(f'paragraph {n} word "{w}" vs voice "{words[j][0] if j < len(words) else None}"')
            events.append({'k': k, 'word': round(t + words[j][1])})
            j += 1; k += 1
        clips.append({'file': 'audio/' + name, 'start': round(t), 'voice': voice})
        summary.append(f'  p{n:02d} {t / 1000:5.1f} s  {voice.split("-")[2]}: {" ".join(spoken)[:70]}')
        t += words[-1][2] + GAP
    events[0]['word'] = 0                         # the opening cues (music, first clip) fire at the very start
    total = t - GAP + 1800                        # hold the end card a moment after the last word
    json.dump({'totalMs': round(total), 'clips': clips, 'script': os.path.basename(script), 'events': events},
              open(os.path.join(OUT, 'timeline.json'), 'w'), indent=1)
    print(f'{os.path.basename(script)}: {k} words, {total / 1000:.1f} s')
    print('\n'.join(summary))

asyncio.run(main())
