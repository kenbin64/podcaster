# Prints each spoken word with the second it is said, to line the clips up with the narration.
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
t = json.load(open(os.path.join(HERE, 'timeline.json')))
txt = open(os.path.join(HERE, '..', 'fasttrack-ad.cuescript.txt'), encoding='utf-8').read()
spoken = [w for w in re.findall(r'\{[^}]*\}|\[[^\]]*\]|[^\s{[]+', txt) if not w.startswith(('{', '['))]
print('  '.join(f"{spoken[e['k']]}@{e['word'] / 1000:.1f}" for e in t['events']))
