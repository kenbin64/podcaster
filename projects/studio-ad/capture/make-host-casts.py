# Writes the cast files for Petunia's on-camera clips (the 3D stage reads them) from the ad's narration, and works
# out how much silence each clip needs before her first word so her mouth lines up with the sound the ad plays.
#   python make-host-casts.py      (after narrate.py)
# The opening cue fires at 0 s but the voice starts LEAD_IN later, so that clip gets that much silence first.
# The closing cue fires on her first word, which comes a moment after her paragraph's sound starts, so that clip
# gets no silence and the ad starts it that moment in (the @ offset printed below).
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
PROJ = os.path.join(HERE, '..')
tl = json.load(open(os.path.join(PROJ, 'video', 'timeline.json')))
host = [c for c in tl['clips'] if 'Natasha' in c['voice']]
first, last = host[0], host[-1]
for name, clip in (('open', first), ('close', last)):
    cast = {'cast': [{'name': 'Petunia', 'look': 'petunia', 'voice': clip['voice']}],
            'lines': [{'who': 'Petunia', 'audio': os.path.abspath(os.path.join(PROJ, 'video', clip['file']))}]}
    json.dump(cast, open(os.path.join(HERE, f'host-{name}.cast.json'), 'w'), indent=1)
# Opening: the cue fires at 0, the sound starts at first['start'].
print('open  lead', first['start'], 'ms')
# Closing: the cue fires on the first word of the last paragraph; the sound started at last['start'].
fire = min(e['word'] for e in tl['events'] if e['word'] >= last['start'])
print('close lead 0 ms, start the clip @%.2f' % ((fire - last['start']) / 1000))
