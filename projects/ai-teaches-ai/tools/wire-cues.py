# Wires graphics and delivery notes into the AI Teaches AI scripts, so the convention is the same in every video.
#   python wire-cues.py            rewrites every script in place (idempotent: it strips what it added before)
#
# Graphics (Ken, 2026-11-21: "nice graphics throughout ... a good presentation recap at the end"):
#   the title slide on the first spoken line; a slide on the first line after each named section; {clear} two
#   speaker lines later so the characters come back between slides; the recap slide on the wrap-up line.
# Delivery (Ken, 2026-11-21: "like YouTube influencers, not robotic"): a note at the start of a line sets its voice
#   delivery (see desktop/voicecast.js): questions are [curious], the topic and the big numbers are [excited],
#   the insider bits are [firm], the openers and the close are [warm]. Lines with no note get the brisk baseline.
import os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SPEAKER = re.compile(r'^(Natasha|William|Puppy):\s*')

# Per video: {section title start: slide file} plus the opening slide (None = no opening slide) and the recap slide.
WIRING = {
    'ai-is-not-software': {'open': None, 'recap': 'slide-06-recap.svg', 'sections': {
        'Where the guessing comes from': 'slide-02-recipe-vs-guesser.svg', 'Two expensive patterns': 'slide-03-what-goes-wrong.svg',
        'What it looks like done right': 'slide-05-two-games.svg', 'Why this is the better deal': 'slide-04-factory.svg'}},
    'claude-in-vscode': {'open': 'slide-02-chat-vs-agent.svg', 'recap': 'slide-07-recap.svg', 'sections': {
        'Install': 'marketplace.png', 'First session': 'slide-04-first-session.svg', 'The first change': 'slide-05-first-change.svg',
        'Three settings': 'slide-06-three-settings.svg'}},
    'the-standing-orders': {'open': None, 'recap': 'slide-06-recap.svg', 'sections': {
        'Where it lives': 'slide-02-two-files.svg', 'The orders': 'slide-03-seven-orders.svg', 'What it looks like': 'slide-04-before-after.svg',
        'Keep it alive': 'slide-05-keep-it-alive.svg'}},
    'memory-over-mcp': {'open': 'slide-01b-notebook.svg', 'recap': 'slide-07-recap.svg', 'sections': {
        'What MCP is': 'slide-03-how-it-flows.svg', 'The gate': 'slide-05-the-gate.svg', 'The numbers': 'slide-06-measured.svg',
        'Build or borrow': 'slide-04-five-tools.svg'}},
    'the-math-behind-ai': {'open': None, 'recap': 'slide-07-recap.svg', 'sections': {
        'Tokens': 'slide-02-tokens.svg', 'Numbers with direction': 'slide-03-direction.svg', 'Weights': 'slide-04-weights.svg',
        'The next word': 'slide-05-next-token.svg'}},
    'directing-not-prompting': {'open': None, 'recap': 'slide-07-recap.svg', 'sections': {
        'Specification first': 'slide-02-specification.svg', 'The follow-up': 'slide-03-follow-ups.svg', 'The insider bit': 'slide-04-confidence.svg',
        'Debugging': 'slide-05-debugging.svg', 'Four habits': 'slide-06-four-habits.svg'}},
}
# Extra graphics inside a section: (video, a phrase the line contains, file). Screenshots Ken takes land here (SHOTS.md).
EXTRA = [
    ('claude-in-vscode', 'Then in VS Code, open the extensions panel', '01-extensions-search.png'),
    ('claude-in-vscode', 'Open the terminal. Type claude.', '03-terminal-claude.png'),
    ('claude-in-vscode', 'Ask it to read the project', '04-read-the-project.png'),
    ('claude-in-vscode', 'Then watch it work', '06-diff.png'),
    ('claude-in-vscode', 'Permissions. The agent asks', '05-permission-prompt.png'),
    ('claude-in-vscode', 'It says the tests pass without showing the run', '07-test-output.png'),
    ('claude-in-vscode', 'One command installs it', 'slide-03-install.svg'),
    ('memory-over-mcp', 'Five tools. Recall returns', 'slide-04-five-tools.svg'),
    ('ai-is-not-software', 'Picture a workshop.', 'slide-04-factory.svg'),
    ('ai-is-not-software', 'Take the human out of the picture.', 'slide-04b-no-human.svg'),
    ('ai-is-not-software', 'The machine hits a fork.', 'slide-04c-fork.svg'),
    ('directing-not-prompting', 'How to talk to a coding AI once it is set up.', 'slide-01b-director.svg'),
    ('the-math-behind-ai', 'The same arithmetic produces the right answer', 'slide-06-same-math.svg'),
    ('ai-is-not-software', 'Software is a recipe.', 'slide-02-recipe-vs-guesser.svg'),
    ('the-math-behind-ai', 'Step one. The model never sees words.', 'slide-01b-tokens-art.svg'),
    ('the-math-behind-ai', 'A radio with billions of knobs', 'slide-04b-knobs.svg'),
    ('claude-in-vscode', 'Hand over the map', 'slide-03b-the-map.svg'),
    ('the-standing-orders', 'Do not fill in blanks. When you do not know', 'slide-02b-edge.svg'),
    ('the-standing-orders', 'Every time the AI does something you had to correct twice', 'slide-05b-seven-art.svg'),
    ('memory-over-mcp', 'A gate on the way in', 'slide-04b-gate-art.svg'),
    # From the asset library (C:\projects\claude-assets), placed after scanning each script (Ken, 2026-11-21).
    ('ai-is-not-software', 'AI is not software. And treating it like software', 'simulation-software-cognition-three-robots.png'),
    ('ai-is-not-software', 'The second is the overcorrection.', 'guardrail-prison-over-engineering-robot.png'),
    ('ai-is-not-software', 'A family board game called FastTrack', 'site-fasttrack-board-your-turn.jpg'),
    ('ai-is-not-software', 'and a crocodile adventure called Chomp', 'chomp-3d-key-art-wide-poster.png'),
    ('ai-is-not-software', 'Here is the number that matters.', 'slide-05-two-games.svg'),       # back to the numbers after the key art
    ('the-math-behind-ai', 'A confident wrong answer is just a likely-looking sequence', 'hallucination-dizzy-monitor-unicorns.png'),
    ('the-standing-orders', 'Write the orders down, because behaviour is set in words', 'ai-constitution-parchment-butterfly-seal.png'),
    ('directing-not-prompting', 'Tokens per correct answer, not tokens per task', 'tokens-are-fuel-robot-gas-pump.png'),
]
CLEAR_BETWEEN = True    # with the living picture, a cleared stage is the hosts talking, so slides clear two lines later
# The living picture (Ken, 2026-11-21): the hosts are on stage the whole time, so content slides and illustrations go
# in the {news} panel (upper right, a third of the width) and only the opener, the title card and the credits take
# the whole frame. Set LIVING = False to go back to full-frame slides.
LIVING = False     # the studio shows the hosts in a corner window over full-frame slides instead (renderComposite)
FULL_ALWAYS = ('slide-00-opener.svg', 'slide-01-title.svg', 'slide-99-credits.svg')
def cue(f): return '{full | ' + f + '}' if (not LIVING or f in FULL_ALWAYS) else '{news | ' + f + '}'
ADDED = re.compile(r'\{cleartext\} (?=\{(?:full|news) \| )|\{((?:full|news) \| (slide-[^}|]+\.svg|marketplace\.png|0\d-[^}|]+\.png|[a-z0-9-]+\.(?:png|jpg|webp))|clear|music \| finish)\}\s*|\[(warm|excited|curious|firm|snarky)\]\s*')


def delivery(spoken, who=''):
    s = spoken.strip()
    if who == 'Puppy': return 'snarky'
    if s.endswith('?') and len(s) < 120: return 'curious'
    if re.search(r"Today's one topic|Here is the number|the number that matters|529|87 percent|seven to thirty four|That is the part nobody tells you", s): return 'excited'
    if re.search(r'insider|Confidence tells you nothing|Nobody tells you', s): return 'firm'
    if re.search(r"^G'day|Wrap it|Hold us to it|Plain version", s): return 'warm'
    return None


def wire(video, conf):
    p = os.path.join(ROOT, video, 'script.cuescript.txt')
    lines = open(p, encoding='utf-8').read().split('\n')
    out, pending, clear_in, spoken_seen = [], None, 0, 0
    section_title = None
    for raw in lines:
        line = ADDED.sub('', raw) if SPEAKER.match(raw) else raw     # strip what an earlier run added (start and in-line)
        m = re.match(r'^\{section \| ([^|}]+)', line)
        if m:
            section_title = m.group(1).strip()
            for key, f in conf['sections'].items():
                if section_title.startswith(key): pending = f
            out.append(line); continue
        sm = SPEAKER.match(line)
        if not sm: out.append(line); continue
        who, rest = sm.group(1), line[sm.end():]
        cues = []
        spoken_seen += 1
        # Line 1: the series opener (Ken's picture of the hosts), then the video's title card from "The ideas ..." in the
        # same line, so the card has the second half of the opener to itself before the first content picture.
        if spoken_seen == 1:
            cues.append(cue('slide-00-opener.svg')); clear_in = 2
            if 'The ideas' in rest: rest = rest.replace('The ideas', cue('slide-01-title.svg') + ' The ideas', 1)
        elif spoken_seen == 2: cues.append('{clear}'); clear_in = 0            # the title card goes; the hosts take the frame
        elif spoken_seen == 3 and conf['open']: cues.append(cue(conf['open'])); clear_in = 2
        if pending: cues.append(cue(pending)); pending = None; clear_in = 2
        for v, phrase, f in EXTRA:                              # inside the line, right before the words it belongs to
            # {cleartext} first: a caption left over from the previous line would sit on the picture's caption band.
            if v == video and phrase in rest: rest = rest.replace(phrase, '{cleartext} ' + cue(f) + ' ' + phrase, 1); clear_in = 2
        if re.search(r'^Wrap it|One thing to take away', rest) or (section_title and section_title.startswith('One sentence') and not cues and clear_in == 0 and 'Hold us' not in rest and re.search(r'^(AI is not software|Install the agent|Write the orders|Give the AI a notebook|Direct, verify)', rest)):
            cues.append(cue(conf['recap'])); clear_in = 99
        # A slide clears two speaker lines later (CLEAR_BETWEEN): the cleared stage is the living picture of the hosts.
        # Without a living picture it is an empty stage with a microphone icon, so set CLEAR_BETWEEN False then.
        if CLEAR_BETWEEN and not cues and clear_in > 0 and '{full | ' not in rest:
            clear_in -= 1
            if clear_in == 0: cues.append('{clear}')
        # The close: the credits card comes up and the music plays its finale under the last sentence.
        if 'Hold us to it.' in rest:
            rest = rest.replace('Hold us to it.', '{cleartext} {full | slide-99-credits.svg} {music | finish} Hold us to it.', 1)
        note = delivery(re.sub(r'\{[^}]*\}', '', rest), who)
        prefix = (' '.join(cues) + ' ' if cues else '') + ('[' + note + '] ' if note else '')
        out.append(f'{who}: {prefix}{rest}')
    open(p, 'w', encoding='utf-8').write('\n'.join(out))
    n_full = sum(l.count('{full |') for l in out); n_notes = sum(len(re.findall(r'\[(warm|excited|curious|firm)\]', l)) for l in out)
    print(f'{video}: {n_full} graphics, {n_notes} delivery notes')


for video, conf in WIRING.items(): wire(video, conf)
