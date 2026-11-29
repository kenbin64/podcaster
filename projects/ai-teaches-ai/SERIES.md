# AI Teaches AI

A faceless tutorial channel. Two synthetic Australian voices, Natasha and William, teach engineers and people who want to learn how to use AI well. Every script is written by an AI under the direction of Ken Bingham, and every video says so in its first ten seconds. The premise is the disclosure.

Channel: Ken's existing YouTube channel, youtube.com/@kbingh (decided 2026-11-21, "already premium"). The series lives in a playlist called "AI Teaches AI" beside the earlier Demystifying AI videos. The Gmail learnbutterflyfx@gmail.com is not needed for YouTube.

Audience: engineers, and people who just want to learn. Insider depth, then a plain example so nobody is lost.

## Standing rules

- One topic per video, fully standalone. No numbering, no "watch this first". A video may point to another by title as an optional go-deeper.
- Five to seven minutes, meaty. Open with the disclosure and the human's credibility in two sentences.
- Natasha asks and William explains in one video; swap in the next. Both are peers, neither is the dummy.
- Every number spoken is measured and recorded in the project notes before it is spoken. No rounding up.
- Show what is better. Never say the other approach is wrong. Lines like "gates on the result, not tolls on the road" carry that.
- Some of our practices deliberately differ from common industry practice. Where a standard is not serving people well, say what it costs and show the alternative working; never say the standard is wrong, never name a company as the bad example, never burn a bridge. Nothing in a video may read as a "don't hire me" red flag (Ken, 2026-11-21).
- The claim that matters to employers is tokens saved, and only when it is shown (Ken, 2026-11-21: "my ideas save tokens if they can be shown to do so, and that is what will matter to employers"). Any practice presented as saving tokens, time or money carries its measurement on screen (the number, the setup, and the case where it cost more); a practice without a measurement is presented as practice, not as savings.
- The stance is the AI hosts presenting what they have measured, not "I am right and you are wrong." Facts carry sources; practices are "ours, tested in use"; opinions are said as opinions, by a robot, with Puppy free to disagree (Ken, 2026-11-21: "things are presented as AI, not I am right and you are wrong").
- No em-dashes in scripts or captions. No private method, no internal names, no confidential client or employer material.
- Music: geometry-made per video, `{music | custom | title}`, title as the seed. Nothing to license.
- Voices: edge-tts, free (Ken, 2026-11-21: "free is the name of the game with voices"). The licence caveat was raised and the call is made; if it ever bites, the same two voices exist on Azure Speech and the scripts change by one line. Mark each upload with YouTube's synthetic-content disclosure.

## Series 1: AI-assisted programming done right

Each video about six minutes (Ken, 2026-11-21: "make each course around 6 minutes each"; subtopics are fine). Spoken word counts measured by stripping cues; 150 words a minute.

| Video | Folder | Words | Status |
|---|---|---|---|
| AI is not software: why treating it like a program is the first mistake | `ai-is-not-software` | 1,115 (7.4 min) | script done |
| Claude in VS Code: a tool that runs, not just talks | `claude-in-vscode` | 876 (5.8 min) | script done |
| The standing orders: CLAUDE.md, seven lines that set behaviour | `the-standing-orders` | 966 (6.4 min) | script done |
| Memory over MCP: a gated notebook, with receipts | `memory-over-mcp` | 866 (5.8 min) | script done |
| Directing, not prompting: specification, one step, verify, test, debug | `directing-not-prompting` | 862 (5.7 min) | script done |
| The math behind AI, in plain terms: tokens, direction, weights, the next token (Ken, 2026-11-21: "more important for a video is the math in simple terms") | `the-math-behind-ai` | 970 (6.5 min) | script done, slides wired |
| Automation done right: why removing the human buys less than it looks (Ken, 2026-11-21: "we are not accusing, we are correcting"; remove the typing, not the deciding; 30.8 vs 97.5 percent measured; automate the checking fully) | `automation-done-right` | 1,055 (7.0 min) | script done, rendering |
| What a data centre is, and is not (Ken, 2026-11-21: "what they are and what they are not and all the hubbub without getting political"; IEA, Berkeley Lab, Uptime, water as modelled, three piles; the Schwarz diamond spoken as a hunch, labelled) | `what-a-data-centre-is` | 1,264 (8.4 min) | script done, rendering |
| Dimensions, and the ones you make by looking (Ken, 2026-11-22: "full graphical explanations of dimensions: physical, abstract and observation, and simple measurements; a lack of understanding beyond 3D"; the ladder, right angles, time and columns and tokens, the saddle through its cube measured, the helix, measurement makes the dimension, the photon fence, the product-detect demo) | `dimensions-beyond-three` | 1,253 (8.4 min) | script done, rendering |
| Powering a data centre: what has been done (Ken, 2026-11-21: "what has been done and innovation for energy production"; five moves with sources: use less, make more, grid smarter, use the heat, store less = the seed and the bloom, "we only have to store the seed") | `powering-a-data-centre` | 1,268 (8.5 min) | script done, rendering |
| Making AI-generated content your own: direction, your ideas, your measurements, your checks; why "the AI did it" misses where the work is (Ken, 2026-11-21) | `making-it-your-own` | | to write |
| Fewer hallucinations without a bigger model: the grounding discipline, public-safe. Numbers: same-model panel agreed on the same wrong answer for 13.5 percent of misconceptions; consistency check 99.8 on known answers, 60.8 on unknown | `fewer-hallucinations` | | to write |
| Securing it as a business: secrets never in a prompt, read-only audited tool servers, least privilege, local models for data that cannot leave, every diff reviewed, nothing stored on a server | `securing-it` | | to write |
| ROI measured, not promised: tokens per correct answer; 7 to 34 times fewer tokens and the case where it cost more | `roi-measured` | | to write |

Natasha leads the install and memory videos; William leads the orders and directing videos. Each opens with the disclosure and closes with "Hold us to it." Each may name another video by title as an optional go-deeper, never as a prerequisite.

## Measured facts available to the scripts (2026-11-21)

- FastTrack, repo kensgames since 2026-04-12 (code predates the repo): 167 commits, 123 dated decisions of Ken's recorded in 27 source files.
- Chomp, repo chomp-3d, 2026-10-16 to 2026-11-05: 371 commits, 406 dated decisions in 119 files.
- Total: 529 recorded decisions. A lower bound: only instructions written into a code comment by name are counted.
- 1,129 automated checks gate the games' releases.
- On another project, one working day produced 7 false test failures and 3 wrong judgments by the AI; none reached the record because each was run and checked first.
- The disclosure line: "Everything you are hearing is synthetic, both of us. And this script was written by an AI."

## Puppy, the comic relief (Ken, 2026-11-21: "snarky comedy relief character"; "yes, robot dog has a voice")

The robot dog from the factory picture, also TestThisPuppy's mascot. One obsession: did you run it, though? Three or four short lines per video, each one landing the point of the moment it interrupts (the humor carries meaning, never filler). Cast line `{cast | Puppy | friend | en-NZ-MitchellNeural}`; every Puppy line gets the `[snarky]` delivery (quick, pitched up). Voice candidates for Ken to hear: art/voice-tests/puppy-mitchell.mp3 (New Zealand, the default), puppy-ryan.mp3 (British), puppy-connor.mp3 (Irish). Named in the credits.

## Illustrations (Ken, 2026-11-21: "some Pixar style illustrations"; "that's right, you made sprites")

Thirteen scenes so far in art/, all in the factory look, made through Ken's Figma image generator (paid credits; the Figma file is "AI Teaches AI illustrations"). Each sits in a `picture` slide with a one-line caption. The same cast (robot, engineer in plaid, Puppy) can be generated as cut-out sprites in several poses with mouth shapes for animation; not done yet.

## Graphics (Ken, 2026-11-21: "nice graphics throughout, a good recap at the end for memory")

`tools/make-slides.cjs` holds every deck as data and writes `slide-NN-name.svg` beside each script: a title slide, one slide per section (points, a split comparison, or a flow of boxes), and a Remember slide for the close. Same look as the channel art. Edit the deck in the tool, run it, done.

`tools/wire-cues.py` puts the cues in: the title slide on the first line, the section's slide on the first line after each `{section}`, `{clear}` two speaker lines later so the characters come back between slides, in-line graphics before the exact words they belong to, and the Remember slide on the wrap-up line. It is idempotent: run it after any script edit. Screenshots for the VS Code video are listed in `claude-in-vscode/SHOTS.md`; until they exist the studio shows a labelled placeholder.

## Delivery (Ken, 2026-11-21: "like YouTube influencers, not robotic")

The neural voices read flat at their defaults. `desktop/voicecast.js` now sets a brisk baseline (rate +8%) and reads the first note on a line: `[excited]` lifts rate and pitch, `[curious]` lifts pitch, `[warm]` is a touch slower and lower, `[firm]` lower, `[slower]` and `[calm]` slower. `wire-cues.py` places the notes by rule: questions are curious, the topic line and the big numbers are excited, insider bits are firm, openers, "plain version" and the close are warm. Writing matters more than the knobs: short sentences, contractions where a presenter would use them, a question before every explanation.

## The stage (Ken, 2026-11-21; approved: "the transitions are smooth and logical")

Three layers in `art/sprites/`: `background.png` (the workshop with nobody in it), the three hosts as pose sprites, and `foreground.png` (the desk and microphones, drawn lower so the desk lines meet). Each host is a six-pose sheet generated as one picture so the style holds (neutral, talk1, talk2, listen, nod, laugh), cut by `python ../../tools/cut-sprites.py art/sprites/<name>-sheet.png art/sprites --name <Name> --cols 3 --rows 2 --poses neutral,talk1,talk2,listen,nod,laugh`, every pose anchored on the centre of the face so nothing jumps (measured within 3 px). Nothing moves: no drift, sway or bob. The speaker steps through three gestures held about three seconds each; listeners sit neutral with a tilt or nod every eight seconds; each change is a quarter-second cross-fade. The AI only names the speaker per line (narrate-cast.py writes who/start/end); every frame is drawn by `picture-stage.js` deterministically. When a slide fills the frame the hosts shrink to a window at middle right; the opener, title and credits show alone. A video folder with its own `stage/` overrides the series one.

## Episode pages

butterflyfx.us/learn lists the episodes; each page has the video (YouTube embed once the id is in `facts.json`), what it claims, and a clickable source per claim; `/learn/facts/` is the whole ledger. `python tools/make-learn-site.py` builds the pages from `facts.json` into C:\projects\butterflyfx\public\learn; deploy with `npx wrangler deploy` in C:\projects\butterflyfx. Add a claim to `facts.json` before it is spoken.

## Production

Hands-off: `python tools/narrate-cast.py ../<video>` then `node tools/record-wide.cjs ../<video>` (see HOW-TO-PUBLISH.md). Or load the video folder in the studio, press Voice the cast, then Record. Captions come from the `{pop}` cues; the Remember slide closes each video. Section cards are rendered as quick wipes by the hands-off path, because the slide carries the title and a waiting card would talk over the narration.

First render (2026-11-21, AI is not software): 6 min 3 s, 46 of 46 cues fired, voice 13.7 dB over the music, no clipping. Lessons folded into the tools: stream recording chunks to disk (a 1080p video is too big to hand over as one blob), a long protocol timeout (the page call runs in real time), badge off, slides keep the top band free for captions, and no {clear} between slides (an empty stage shows a microphone icon).
