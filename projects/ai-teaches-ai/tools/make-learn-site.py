# Builds the AI Teaches AI pages on butterflyfx.us from facts.json: an episode list, one page per episode with the
# video (YouTube embed once the id is in facts.json, the opening card until then), the episode's claims with labels
# and clickable sources, and the full ledger. Ken, 2026-11-21: "a website that lists the episodes and has clickable
# sources where the info came from, about the video and the video itself; we also put them on YouTube."
#   python make-learn-site.py        writes C:\projects\butterflyfx\public\learn\** and public\img\learn\*.jpg
#   then: cd C:\projects\butterflyfx && npx wrangler deploy
import html, json, os, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
SERIES = os.path.dirname(HERE)
SITE = r'C:\projects\butterflyfx\public'
LEARN = os.path.join(SITE, 'learn')
IMG = os.path.join(SITE, 'img', 'learn')
CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
DATA = json.load(open(os.path.join(SERIES, 'facts.json'), encoding='utf-8'))
SOURCES, EPISODES = DATA['sources'], DATA['episodes']
LABEL_NOTE = {
    'Measured': "Ken's own runs, recorded in his project notes as they were made",
    'Established': 'checkable against a public source, linked',
    'Practice': "Ken's working method, tested in use; not claimed as original or as the only way",
    'Framing': 'an analogy, said as one on screen',
}
E = html.escape


def head(title, desc, canonical, image='https://butterflyfx.us/img/learn/opener.jpg'):
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{E(title)} · AI Teaches AI · Kenneth W. Bingham</title>
<meta name="description" content="{E(desc)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="{canonical}">
<link rel="icon" href="/assets/butterfly.png">
<link rel="stylesheet" href="/site.css">
<meta property="og:type" content="article">
<meta property="og:url" content="{canonical}">
<meta property="og:title" content="{E(title)} · AI Teaches AI">
<meta property="og:image" content="{image}">
<meta property="og:description" content="{E(desc)}">
<style>
  .ep-grid {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 18px; margin: 18px 0; }}
  .ep-card {{ display: block; border: 1px solid rgba(127,127,127,0.25); border-radius: 14px; overflow: hidden; text-decoration: none; color: inherit; }}
  .ep-card img {{ width: 100%; aspect-ratio: 16/9; object-fit: cover; display: block; }}
  .ep-card .body {{ padding: 12px 14px 14px; }} .ep-card h3 {{ margin: 0 0 4px; font-size: 18px; }} .ep-card p {{ margin: 0; font-size: 14px; opacity: 0.8; }}
  .video {{ position: relative; aspect-ratio: 16/9; border-radius: 14px; overflow: hidden; background: #0b1020; margin: 14px 0 20px; }}
  .video iframe, .video img {{ position: absolute; inset: 0; width: 100%; height: 100%; border: 0; object-fit: cover; }}
  .video .soon {{ position: absolute; left: 0; right: 0; bottom: 0; padding: 10px 14px; background: rgba(11,16,32,0.8); color: #fff; font-size: 14px; }}
  table.claims {{ width: 100%; border-collapse: collapse; margin: 10px 0 24px; font-size: 15px; }}
  table.claims th, table.claims td {{ text-align: left; vertical-align: top; padding: 9px 10px; border-bottom: 1px solid rgba(127,127,127,0.25); }}
  .tag {{ display: inline-block; padding: 1px 9px; border-radius: 999px; font-size: 12px; font-weight: 700; color: #fff; white-space: nowrap; }}
  .Measured {{ background: #1f6f6a; }} .Established {{ background: #2a4f8a; }} .Practice {{ background: #8a5a1f; }} .Framing {{ background: #5a3a7a; }}
  .legend span {{ margin-right: 10px; font-size: 14px; }}
  @media (max-width: 700px) {{ table.claims, table.claims thead, table.claims tbody, table.claims tr, table.claims th, table.claims td {{ display: block; }} table.claims thead {{ display: none; }} table.claims td {{ border: 0; padding: 3px 0; }} table.claims tr {{ border-bottom: 1px solid rgba(127,127,127,0.25); padding: 10px 0; }} }}
</style>
</head>
<body>
<header class="masthead">
  <div class="wrap">
    <a class="brand" href="/">Kenneth&nbsp;W.&nbsp;Bingham</a>
    <nav>
      <a href="/">Home</a>
      <a href="/#work">Work</a>
      <a href="/learn/">AI Teaches AI</a>
      <a href="/resume.html">Resume</a>
      <a href="/about.html">About</a>
      <a href="/contact.html">Contact</a>
      <a href="https://github.com/kenbin64" rel="noopener">GitHub</a>
    </nav>
  </div>
</header>
'''


FOOT = '''
<footer class="wrap" style="padding:30px 0 50px;font-size:14px;opacity:0.8">
  <p>AI Teaches AI is hosted by AI and directed by human: every line is written under direction from Kenneth W. Bingham's own work and measurements. Every number, date and mechanism is checked against a source before it is spoken; the working practices are his, tested in use, and labelled as practice. If a row here is wrong, it is corrected here and in the next render of the video.</p>
  <p><a href="https://www.youtube.com/@kbingh" rel="noopener">The channel on YouTube</a> · <a href="/learn/facts/">The full ledger</a> · <a href="https://playbutterflyfx.com" rel="noopener">The games</a> · <a href="https://github.com/kenbin64" rel="noopener">The code</a></p>
</footer>
</body>
</html>
'''


def source_link(key):
    s = SOURCES[key]
    return f'<a href="{E(s["url"])}" rel="noopener">{E(s["name"])}</a>' if s['url'] else E(s['name'])


def claims_table(ep):
    rows = []
    for c in ep['claims']:
        srcs = [c['source']] + c.get('also', [])
        rows.append(f'<tr><td><span class="tag {c["label"]}">{c["label"]}</span></td><td>{E(c["claim"])}</td><td>{"<br>".join(source_link(k) for k in srcs)}</td></tr>')
    return '<table class="claims"><thead><tr><th>Label</th><th>What the episode says</th><th>Where it comes from</th></tr></thead><tbody>' + ''.join(rows) + '</tbody></table>'


def legend():
    return '<p class="legend">' + ' '.join(f'<span><span class="tag {k}">{k}</span> {E(v)}</span>' for k, v in LABEL_NOTE.items()) + '</p>'


def video_block(ep):
    if ep.get('youtube'):
        return f'<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/{E(ep["youtube"])}" title="{E(ep["title"])}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>'
    return f'<div class="video"><img src="/img/learn/{E(ep["slug"])}.jpg" alt="{E(ep["title"])}: opening card"><div class="soon">The video is being published on YouTube; the embed appears here as soon as it is up. <a href="https://www.youtube.com/@kbingh" rel="noopener" style="color:#8fd3ff">The channel</a></div></div>'


def episode_page(ep):
    url = f'https://butterflyfx.us/learn/{ep["slug"]}/'
    body = head(f'{ep["title"]}: {ep["subtitle"]}', ep['summary'], url, f'https://butterflyfx.us/img/learn/{ep["slug"]}.jpg')
    body += f'''
<section class="hero">
  <div class="wrap">
    <p class="kicker">AI Teaches AI · episode {ep["number"]} · hosted by AI, directed by human</p>
    <h1>{E(ep["title"])}</h1>
    <p class="lede">{E(ep["subtitle"][0].upper() + ep["subtitle"][1:])}. {E(ep["summary"])}</p>
    {video_block(ep)}
    <h2>What this episode says, and where it comes from</h2>
    {legend()}
    {claims_table(ep)}
    <p><a class="btn ghost" href="/learn/">All episodes</a> <a class="btn ghost" href="/learn/facts/">The full ledger</a></p>
  </div>
</section>
'''
    return body + FOOT


def index_page():
    url = 'https://butterflyfx.us/learn/'
    cards = ''.join(f'<a class="ep-card" href="/learn/{E(ep["slug"])}/"><img src="/img/learn/{E(ep["slug"])}.jpg" alt="" loading="lazy"><div class="body"><h3>{ep["number"]}. {E(ep["title"])}</h3><p>{E(ep["subtitle"])}</p></div></a>' for ep in EPISODES)
    body = head('AI Teaches AI', 'A video series hosted by AI and directed by human: short, topical, informative episodes on using AI well, every fact checked against a source and listed with it.', url)
    body += f'''
<section class="hero">
  <div class="wrap">
    <p class="kicker">a video series · hosted by AI, directed by human</p>
    <h1>AI Teaches AI</h1>
    <p class="lede">Natasha, William and Puppy the robot dog teach engineers and curious people how to use AI well, from Kenneth W. Bingham's own work and measurements. Each episode page has the video, what it claims, and a link to where every claim comes from.</p>
    <div class="btn-row"><a class="btn" href="https://www.youtube.com/@kbingh" rel="noopener">Watch on YouTube</a> <a class="btn ghost" href="/learn/facts/">The full ledger</a></div>
    <div class="ep-grid">{cards}</div>
  </div>
</section>
'''
    return body + FOOT


def ledger_page():
    url = 'https://butterflyfx.us/learn/facts/'
    body = head('The fact ledger', 'Every number, date and mechanism spoken in the AI Teaches AI videos, by episode, with its label and source.', url)
    body += f'''
<section class="hero">
  <div class="wrap">
    <p class="kicker">AI Teaches AI · the ledger</p>
    <h1>Every claim, with its source</h1>
    <p class="lede">Every number, date and mechanism spoken in the series was checked against a source before it was spoken. The working practices are Kenneth W. Bingham's, tested in use, and labelled as practice rather than claimed as original or universal. Analogies are said as analogies.</p>
    {legend()}
'''
    for ep in EPISODES:
        body += f'<h2>{ep["number"]}. <a href="/learn/{E(ep["slug"])}/">{E(ep["title"])}</a></h2>{claims_table(ep)}'
    body += '<h2>All sources</h2><ul>' + ''.join(f'<li>{source_link(k)}</li>' for k in SOURCES) + '</ul></div></section>'
    return body + FOOT


def thumbnail(ep):
    svg = os.path.join(SERIES, ep['slug'], 'slide-01-title.svg')
    out = os.path.join(IMG, ep['slug'] + '.jpg')
    if not os.path.exists(svg): return
    png = out[:-4] + '.png'
    subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--window-size=1920,1080', '--screenshot=' + png, 'file:///' + svg.replace('\\', '/')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    from PIL import Image
    Image.open(png).convert('RGB').resize((960, 540)).save(out, quality=84); os.remove(png)


def main():
    os.makedirs(LEARN, exist_ok=True); os.makedirs(IMG, exist_ok=True)
    from PIL import Image
    Image.open(os.path.join(SERIES, 'art', 'aiteachesai-opener.png')).convert('RGB').save(os.path.join(IMG, 'opener.jpg'), quality=86)
    open(os.path.join(LEARN, 'index.html'), 'w', encoding='utf-8').write(index_page())
    os.makedirs(os.path.join(LEARN, 'facts'), exist_ok=True)
    open(os.path.join(LEARN, 'facts', 'index.html'), 'w', encoding='utf-8').write(ledger_page())
    for ep in EPISODES:
        d = os.path.join(LEARN, ep['slug']); os.makedirs(d, exist_ok=True)
        open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(episode_page(ep)); thumbnail(ep)
    page = open(os.path.join(LEARN, 'facts', 'index.html'), encoding='utf-8').read()
    leaks = [w for w in ('C:\\', 'D:\\', 'zxy', 'Dynamo', 'Roadhouse') if w in page]
    print(f'{len(EPISODES)} episode pages, the list and the ledger -> {LEARN}; private words on the ledger: {leaks or "none"}')


main()
