# Turns FACTS.md (the series' fact ledger) into the public page playbutterflyfx.com/learn/facts, which the credits of
# every video point to. Ken, 2026-11-21: "facts site sources; state that all facts were checked for accuracy and sourced."
# Public-safe: local file paths and private document names are replaced with plain descriptions before publishing.
#   python make-facts-page.py        writes C:\projects\playbutterflyfx\learn\facts.html (then node build.mjs, then deploy)
import html, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', 'FACTS.md')
OUT = r'C:\projects\playbutterflyfx\learn\facts.html'

# Anything that must not reach a public page: local paths and private document names, replaced by plain words.
PRIVATE = [
    (re.compile(r'D:\\Projects\\\S+'), "Ken's working-rules document"),
    (re.compile(r'C:\\Users\\[^\s|]+'), "Ken's standing-orders file"),
    (re.compile(r'C:\\projects\\[^\s|)]+'), 'the project folder'),
    (re.compile(r'\(shots/[^)]+\)'), ''),
    (re.compile(r'`grep[^`]*`'), 'a search of the scripts'),
]


def clean(text):
    for pat, rep in PRIVATE: text = pat.sub(rep, text)
    return text


def inline(md):
    s = html.escape(md)
    s = re.sub(r'`([^`]+)`', r'<code>\1</code>', s)
    s = re.sub(r'\[(Measured|Established|Practice|Framing|Not claimed)\]', r'<span class="tag \1">\1</span>', s)
    return s


def convert(md):
    out, table = [], []
    def flush():
        if not table: return
        head, rows = table[0], [r for r in table[2:]]
        out.append('<table><thead><tr>' + ''.join(f'<th>{inline(c.strip())}</th>' for c in head.strip('|').split('|')) + '</tr></thead><tbody>')
        for r in rows: out.append('<tr>' + ''.join(f'<td>{inline(c.strip())}</td>' for c in r.strip('|').split('|')) + '</tr>')
        out.append('</tbody></table>'); table.clear()
    for line in md.split('\n'):
        if line.startswith('|'): table.append(line); continue
        flush()
        if line.startswith('# '): out.append(f'<h1>{inline(line[2:])}</h1>')
        elif line.startswith('## '): out.append(f'<h2>{inline(line[3:])}</h2>')
        elif line.strip(): out.append(f'<p>{inline(line)}</p>')
    flush()
    return '\n'.join(out)


md = clean(open(SRC, encoding='utf-8').read())
md = md.replace('# Fact ledger for the AI Teaches AI scripts', '# AI Teaches AI: the fact ledger')
body = convert(md)
page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AI Teaches AI: the fact ledger</title>
<meta name="description" content="Every number, date and mechanism spoken in the AI Teaches AI videos, with its source and a label. Practices are labelled as practices. Updated with every video.">
<style>
  :root {{ --ink: #eef1ff; --soft: #b8bfdc; --gold: #ffb74d; --bg: #0b1020; --card: rgba(20, 30, 55, 0.85); --line: rgba(255, 255, 255, 0.16); }}
  * {{ box-sizing: border-box; }}
  body {{ margin: 0; background: radial-gradient(ellipse at top, #1b2a5a, var(--bg) 70%); color: var(--ink); font: 16px/1.55 system-ui, -apple-system, Segoe UI, sans-serif; }}
  main {{ max-width: 1040px; margin: 0 auto; padding: 24px 16px 60px; }}
  a {{ color: #8fd3ff; }}
  h1 {{ font-size: clamp(28px, 6vw, 44px); margin: 0 0 8px; }} h1 + p {{ color: var(--soft); }}
  h2 {{ font-size: 22px; margin: 34px 0 10px; color: var(--gold); border-bottom: 1px solid var(--line); padding-bottom: 6px; }}
  .lede {{ background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 14px 18px; margin: 18px 0 26px; }}
  table {{ width: 100%; border-collapse: collapse; margin: 10px 0 18px; font-size: 15px; }}
  th, td {{ text-align: left; vertical-align: top; padding: 8px 10px; border-bottom: 1px solid var(--line); }}
  th {{ color: var(--soft); font-weight: 600; }}
  code {{ background: rgba(255,255,255,0.08); padding: 1px 5px; border-radius: 5px; font-size: 14px; }}
  .tag {{ display: inline-block; padding: 1px 8px; border-radius: 999px; font-size: 12px; font-weight: 700; margin-right: 4px; }}
  .Measured {{ background: #1f6f6a; }} .Established {{ background: #2a4f8a; }} .Practice {{ background: #6a4a1f; }} .Framing {{ background: #5a3a7a; }}
  .back {{ display: inline-block; margin-bottom: 14px; }}
  @media (max-width: 700px) {{ table, thead, tbody, tr, th, td {{ display: block; }} thead {{ display: none; }} td {{ border: 0; padding: 4px 0; }} tr {{ border-bottom: 1px solid var(--line); padding: 10px 0; }} }}
</style>
</head>
<body>
<main>
  <a class="back" href="../">‹ ButterflyFx Games</a>
  <div class="lede"><strong>Every number, date and mechanism spoken in the AI Teaches AI videos was checked against a source before it was spoken.</strong> The working practices are Ken Bingham's, tested in use, and are labelled as practice rather than claimed as original or universal. Analogies are said as analogies. If a row is wrong, it is corrected here and in the next render of the video. Videos: <a href="https://www.youtube.com/@kbingh">youtube.com/@kbingh</a>.</div>
{body}
</main>
</body>
</html>
'''
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'w', encoding='utf-8').write(page)
print('written:', OUT, len(page), 'bytes')
leaks = [w for w in ('C:\\', 'D:\\', 'zxy', 'Dynamo', 'Roadhouse') if w in page]
print('private words left on the page:', leaks or 'none')
