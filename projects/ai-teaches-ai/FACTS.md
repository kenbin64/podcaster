# Fact ledger for the AI Teaches AI scripts

Ken, 2026-11-21: "always check and double check the facts, because wrong info will break my credibility and the credibility of anyone who uses it." Every number, date, name and mechanism spoken in a script is listed here with where it comes from and a label. A claim that cannot be sourced is rewritten or cut before the render. Labels: [Measured] Ken's own runs, recorded in his project notes; [Established] checkable against public documentation; [Practice] a working method Ken uses and has tested in use, not claimed as original or as the only way; [Framing] an analogy, said as one on screen; [Not claimed] deliberately left out.

Ken, 2026-11-21: "not all has to be sourced; for instance directives, not sure if it's something I came up with or is common practice." So practices carry the [Practice] label and the videos say "the working practices are ours, tested in use," rather than claiming a source or originality for them.

## Practices ([Practice]: Ken's working method, tested in use, origin not claimed)

| Practice as spoken | Where it comes from | Status |
|---|---|---|
| The seven standing orders (follow the user's lead; do not fill in blanks; verify, test, then proceed; say what ran and what I must run; state every path; label claims; not a yes-man) | Ken's own CLAUDE.md, written one line per lesson over months of daily use | [Practice]; that a standing file is read every session is [Established] Claude Code behaviour; whether others write the same orders is not claimed |
| Specification first; one step, then show me; read every change | Ken's method on FastTrack, Chomp and the tools | [Practice] |
| The three follow-ups: verify that; run the tests and paste the output; what could be wrong with this | Ken's method | [Practice] |
| Debugging in order: whole error, cause first, failing test, fix, run again | Ken's method; the failing-test-first step matches widely taught test-driven practice | [Practice] |
| Commit small; no secrets in prompts; new task, new session; tokens per correct answer | Ken's method; tokens per correct answer is the unit of his own benchmark | [Practice], the unit is [Measured] in his benchmark |
| Gate what goes into memory: no source, no memory; near-duplicates refused; updates name what they replace | kravitz-mind's design | [Practice], its effect is [Measured] in the benchmark |
| The factory: robots at the inputs, the human on the transform and the tests, validation at the output, none skipped | Ken's framing, 2026-11-21 | [Practice] and [Framing] |

## Claims about Ken's own work (all [Measured] unless marked)

| Claim as spoken | Source | Status |
|---|---|---|
| Two 3D browser games built with AI over the last seven months, FastTrack and Chomp, live and free at playbutterflyfx.com | kensgames repo first commit 2026-04-12 (FastTrack code predates it); chomp-3d repo 2026-10-16 to 11-05; portal live since 2026-10-21 | [Measured] "seven months" is from April to November 2026 |
| 529 places where the code records a decision the human made, most with the date | grep of dated "Ken, 2026-..." comments: FastTrack 123 in 27 files, Chomp 406 in 119 files, counted 2026-11-21 | [Measured], a lower bound |
| "Winner goes first", "Wally never kills anything", a 3D character model thrown out for its arms and shoulders | Ken's instructions on 2026-11-20 (FastTrack replay), the Chomp design rule, and the rejected studio promo model | [Measured] |
| 1,129 automated checks gate every release of the games | the games' test suites, counted when the portfolio page was written | [Measured] |
| 7 false test failures and 3 wrong judgments by the AI in one day, none reached the record | D:\Projects\zxy\DIRECTIVE.md, measured 2026-08-30; the scripts say "on another of his projects" | [Measured] |
| 15 years shipping software | resume, 2011 to 2026 | [Measured] |
| "measures AI coding tools for a living" | Handshake AI fellowship, since 2026-07 | [Measured]; no task contents, pay or internal names are spoken |
| kravitz-mind: five tools recall, open, remember, check, report | C:\projects\kravitz-mind, public on GitHub | [Measured] |
| 116 real notes, 30 everyday questions, right subject first 87%, top three 100% | kravitz-mind benchmark, 2026-11-16 | [Measured] |
| 7 to 34 times fewer tokens on short sessions; long note-heavy sessions cost more; 13% wrong first pick | same benchmark; token counts are estimates at 4 characters per token | [Measured], estimate stated in the notes |
| The seven standing orders are the ones in his own file | C:\Users\kbingh\.claude\CLAUDE.md working directives | [Measured] |
| The music is made by geometry, no samples, no AI | surface-music.js, test-surface-music.cjs 39 of 39 | [Measured] |
| The voices are synthetic; the script was written by an AI directed line by line by a human | this project | [Measured] |

## Automation Done Right (episode 7, 2026-11-21)

| Claim as spoken | Source | Status |
|---|---|---|
| A fully automated agent pipeline on a small local model answered 30.8% right; the gated design on the same model 97.5% right, 0% wrong, 2.5% abstain, 107 tokens per correct answer; pass bars written before the run, held-out tasks | reliability benchmark, October to November 2026 | [Measured] |
| 13% of first picks wrong on the memory benchmark; with the gate a wrong pick costs an extra lookup instead of being stored | kravitz-mind benchmark | [Measured] |
| 529 recorded decisions in the two games' code | counted 2026-11-21 | [Measured] |
| A model writes a function in seconds, a person reads it in minutes | illustrative | [Framing], said as "the maths says" |
| Remove the typing, not the deciding; automate the checking fully; the human writes the specification and makes the call | Ken's practice | [Practice] |
| "Same cost within a few tokens" between the two pipelines | NOT in the measurements | cut before the render, 2026-11-21 |

## What a Data Centre Is, and Is Not (episode 8, 2026-11-21)

| Claim as spoken | Source | Status |
|---|---|---|
| About 415 TWh in 2024, roughly 1.5% of world electricity; base case about 945 TWh by 2030, just under 3% | IEA, Energy and AI, April 2025 | [Established] |
| US 4.4% of electricity in 2023 (176 TWh), 6.7 to 12% by 2028, driven mainly by AI hardware, bottom-up from counted equipment | Berkeley Lab 2024 US Data Center Energy Usage Report, DOE release December 2024 | [Established] |
| Industry average PUE 1.52 in 2026, near 1.5 for years; "about a third goes to cooling and overhead" | Uptime Institute Global Data Center Survey 2026 (self-reported) | [Established]; the third is arithmetic on 1.52 |
| 100 MW IT load: 0.5 to 2.5 million gallons a day by climate and cooling design | UC Riverside, arXiv 2603.02705 (modelled) | [Established] as a model |
| 150 MW: about 2.7 million gallons a day with evaporative water-cooled chillers; about 190,000 with chip liquid cooling and dry coolers | EPRI brief | [Established] as an engineering estimate |
| Most companies do not publish individual facilities' water use | Civil Beat, August 2025 | [Established] |
| Gyroid and Schwarz diamond are studied as 3D-printed heat exchangers; diamond beat gyroid at low flow (2025); alike at matched surface per volume (2024); mostly numerical | SAE 2025; Energies 2024; Energies 2025 review | [Established] |
| "A large data centre asks for as much power as a small city" | order-of-magnitude illustration | [Framing] |
| The Schwarz diamond as a data-centre cooling solution | none | [Not claimed]; spoken as Ken's hunch, labelled as one |
| z=xy, the manifold framing, the lens registry, any private method | | never spoken in public, by standing rule |

Split 2026-11-21: Ken asked for "what has been done and innovation for energy production as well"; one script would have run near 14 minutes, so the energy half and the seed section became episode 9. Each video stands alone and points to the other by title.

## Powering a Data Centre: What Has Been Done (episode 9, 2026-11-21)

| Claim as spoken | Source | Status |
|---|---|---|
| Today's supply, by what the buildings consume: coal about 30%, renewables 27%, gas 26%, nuclear 15%; US gas over 40%; to 2030 renewables nearly half the growth, gas and coal over 40% of it; first SMRs after 2030 | IEA, Energy and AI, Energy supply for AI page (fetched 2026-11-21) | [Established] |
| PUE 1.52 industry average; 1.09 Google fleet-wide for 2025; "the gap is about a third of the bill" | Uptime 2026; datacenters.google/efficiency (fetched 2026-11-21) | [Established]; the third is arithmetic on 1.52 against 1.09 |
| Outside air, aisle containment, liquid to the chip as public methods; liquid cuts water about 14x | general practice; EPRI brief (2.7M against 190k gallons a day) | [Established] |
| Crane Clean Energy Center: Microsoft 20-year PPA announced September 2024; 835 MW; expected 2028; first restart of a closed US reactor | Constellation newsroom February 2025; Utility Dive September 2024 | [Established]; "first restart" is Utility Dive's wording ("would be the first such reactivation") |
| Google + Kairos about 500 MW by 2030 (October 2024); Amazon + X-energy more than 5 GW by 2039, Energy Northwest first four units 320 MW | TechCrunch 2024-10-14; Data Center Frontier | [Established] as announced targets |
| Google + Fervo 115 MW Nevada via NV Energy; Meta + Sage up to 150 MW, first stage 2027 | ENR; Canary Media | [Established] as announced targets; the 150 MW NV Energy deal is Ormat, not Fervo, and is not spoken |
| AEP up to 1 GW of Bloom fuel cells, November 2024, first 100 MW | Bloom Energy press release on Business Wire | [Established] |
| On-site gas turbines called "bridge power", five to seven years to a grid connection | Utility Dive (Conduit Power, Texas) | [Established] as the developers' own description; no company is named as a bad example |
| Duke, February 2025: 76 GW at 0.25% curtailment (about a tenth of US peak), 98 GW at 0.5%, 126 GW at 1%; average event about two hours | Nicholas Institute report page; Utility Dive; S&P Global | [Established]; the report page blocks scripted fetches, numbers confirmed through three secondary reports |
| Google, August 2025: demand-response agreements with Indiana Michigan Power and TVA, shifting or reducing ML workloads during certain hours or times of year | blog.google post dated 2025-08-04 (fetched 2026-11-21) | [Established]; the post does not spell out the terms, so the episode says only what the post says |
| Odense: district heating water through the cooling, heat pumps lift it, "more than ten thousand homes" | Ramboll project page (12,000 homes, 215,000 MWh); earlier phases 6,900 and 11,000 in other sources | [Established]; spoken as "more than ten thousand" to stay under every published figure |
| Stockholm: the district heating company buys data-centre heat; a tenth of the city's heat by 2035 | Axios 2022 on Stockholm Data Parks | [Established] as the stated goal |
| "A training run can pause two hours, a hospital's records cannot"; "a bridge is only a bridge if the other end gets built" | Ken's framing | [Framing] |
| Seed-and-bloom storage: 14.7 to 79x smaller than Brotli + PNG-style filters on structured synthetic fields; no win on random; lossless, hash-checked | residual method published 2026-11-16 at butterflyfx.us/residual-method.html; measured 2026-11-15 and 2026-11-16 | [Measured]; the 14.7x (saddle plus ripple) is the realistic case, 79x the best |
| Limits: rules hand-chosen, fields generated by rules (best case); regenerating about 4.5x slower than a local read, faster than a remote fetch; PNG beat every scheme on real photographs | Ken's framework notes | [Measured] |
| Seed-and-bloom at data-centre scale; that any announced plant is delivering today beyond what its source states | none | [Not claimed] |
| "Compression" | | the word is avoided on purpose: representation, seed and bloom (Ken's canonical terms) |
| The 35 GW of self-generated power by 2030 figure seen in secondary coverage | attribution could not be pinned to its report | cut before the render |

## Dimensions: linear, spatial, and the view that adds one (episode 10, 2026-11-22)

Ken: "a video with our Aussie friends and Pup with full graphical explanations of dimensions"; then, the same day, "just on dimensions, add the car analogy, and more graphics: a point, then a line, then a width, all linear and additive; then spatial, where the linear measurement does not go away but multiplies; the fourth as a line of volumes, outward or inward; observation as the perpendicular view." Every figure is drawn from numbers by tools/dimension-figures.cjs, so the tiles and boxes on screen can be counted.

| Claim as spoken | Source | Status |
|---|---|---|
| A dimension is a direction at right angles to every direction you already have; each sees the others as a single point | orthogonal directions: the projection of one onto another is zero (dot product; Gram-Schmidt) | [Established] as the definition; Ken's wording |
| Along a line measurements add: three metres and four metres is seven metres of fence | arithmetic | [Established] |
| A plane is a line of widths: four across, three deep, twelve tiles, not seven; a volume is a stack of planes: four by three by two, twenty four boxes | area = length x width, volume = area x height, the counting product rule; the figures draw exactly those counts | [Established]; "linear versus spatial" is Ken's naming, from his directive |
| A finished object is one point in the next dimension up; the fourth is a line of whole volumes, outward (frames of a film), inward (a Russian doll), reflected (two facing mirrors); time as a sequence of events, an instant one point of it, adding along itself and multiplying space as the fourth | Ken, 2026-11-22 | [Framing], said as the easiest way to think about it |
| A cube inside a cube with the corners joined is the tesseract | Tesseract | [Established] |
| The horizon is about five kilometres away from standing height and about thirty six from a hundred metres up | horizon distance: about 3.57 km x sqrt(height in m): 4.7 km at 1.7 m, 35.7 km at 100 m | [Established], spoken rounded ("about") |
| From orbit the Earth is a sphere | figure of the Earth (a sphere to within a third of a percent) | [Established] |
| The car ladder: a bolt is a point of a part, a part a point of the car, the car one object, a row a length, a lot a plane, a multi-level car park a volume, the structure one point of a city block, and on up; every whole is one point of the level above; a dimension is a view you get once you are in it | Ken, 2026-06-26 ("the car as one unit"; "a perspective you only get once you are in it") and 2026-11-22 (the ladder) | [Framing], said as "Ken's own picture" |
| Learning is the corner: pivot ninety degrees at one point into a direction that was there all along | Ken, 2026-06-26 ("you cannot see the new perpendicular until you turn the corner") | [Framing] |
| Extra spatial dimensions in physics; spacetime; quantum measurement; the saddle views, the helix and the product detector from the first cut | | [Not claimed]; not said on screen (Ken's rule 2026-11-22: what is not shown or proven is not mentioned, and no claim is made and then disavowed in a video) |

## Claims about how the tools work ([Established])

| Claim as spoken | Checkable against | Status |
|---|---|---|
| Claude Code installs with `npm install -g @anthropic-ai/claude-code`, with Node installed first | Anthropic's Claude Code documentation | [Established] |
| There is a Claude Code extension for VS Code, installed from the Marketplace, giving a panel beside the code; it also runs from any terminal | the Marketplace page captured 2026-11-21 (shots/marketplace.png): "Claude Code for VS Code", Anthropic, Install button, "Prefer the terminal?" setting | [Established] |
| The agent reads files, edits them and runs commands, and asks permission before running a command or editing a file by default | Claude Code documentation; the Marketplace page says "runs Terminal commands with your permission" | [Established] |
| CLAUDE.md is read at the start of every session; a home-folder file applies everywhere, a project file applies to that project; `/init` writes a starting one | Claude Code documentation (memory files) | [Established] |
| MCP, the Model Context Protocol, is a standard for exposing named tools a model can call; `claude mcp add <name> -- <command>` registers a server | Claude Code and MCP documentation | [Established] |
| The agent "has a built-in notes feature that saves what you tell it to remember" | Claude Code's memory feature | [Established], stated generally on purpose |

## Claims about how language models work ([Established], simplified on purpose)

| Claim as spoken | Checkable against | Status and wording guard |
|---|---|---|
| Text is cut into tokens; each has a number from a fixed list; "for many models the list is roughly a hundred thousand pieces long" | OpenAI's cl100k tokenizer has about 100,000 entries; Llama 3 uses 128,000; Anthropic does not publish Claude's vocabulary size | [Established] for "many models"; the script no longer says it of all models |
| A token is about three quarters of a word in English on average | OpenAI's tokenizer guidance (roughly 4 characters or three quarters of a word per token) | [Established] as a rule of thumb, said "on average" |
| "Unbelievable might be un, believ, able" | illustrative; actual splits vary by tokenizer | [Framing], said with "might be" |
| Models can miscount letters in a word; "half the famous models said two" Rs in strawberry | widely reproduced in 2024 across several major chat models | [Established] as a known failure; "half" is deliberately loose, Puppy's line, not a statistic |
| Each token becomes a list of numbers thousands long; similar meanings point in similar directions | embedding dimensions of 4,096 (Llama) to 12,288 (GPT-3) | [Established] |
| king minus man plus woman is closest to queen | Mikolov et al. 2013, word2vec analogies | [Established], the script says "check it yourself" |
| A layer multiplies by weights, adds, squashes into a range; dozens of layers | standard transformer description | [Established], simplified |
| Attention is a weighted average over the earlier tokens deciding how much each matters | Vaswani et al. 2017 | [Established], simplified |
| Training: guess the hidden next token, measure the error, nudge every weight a little, repeat; no facts typed in | gradient descent on next-token loss | [Established], simplified |
| Output: a score for every token on the list, turned into probabilities, one picked; temperature sets how adventurous | softmax and temperature sampling | [Established] |
| "There is no separate solving step"; showing working writes intermediate tokens that make later tokens more likely right | chain-of-thought prompting literature (Wei et al. 2022) | [Established], the mechanism is stated as what it is, not as reasoning in the human sense |
| Streaming shows each token as it is picked | how chat interfaces stream | [Established] |
| "The same arithmetic produces the right answer and the wrong one; no step checks against the world" | follows from the above | [Established] |
| "Very long conversations get muddled: the averages blur" | [Framing]: attention dilution is a real effect, the sentence is an analogy and is said as one | [Framing] |

## Analogies said as analogies ([Framing])

Software is a recipe and AI is a guesser; the brilliant new hire who verified nothing; the consultant on the phone versus the person at your desk; the map handed over on day one; a notebook with a tab index; a radio with billions of knobs; the city map where distance is meaning; toll booths on the road versus a gate at the end; the factory with robots at the inputs, the human on the transform and tests, the stamp at the output.

## Not claimed, on purpose

That anyone plays the games (no play counts exist); that small tasks beat big ones as a law (said as the practice that worked); any Handshake task content, pay or internal names; that the AI "learns" from memory (it retrieves); that the music or voices involve a licence (geometry music needs none; the voices are a free service and the licence question was Ken's call); that the model reasons or thinks in the human sense.

## How to keep this current

Add a row before a new claim is spoken. When a number is re-measured, change the row and the script in the same edit. `grep -n "[0-9]" */script.cuescript.txt` lists every spoken number to check against this file.

## The Shape That Holds Data (episode 11, 2026-11-23)

Ken: "This is z=xy. I have had trouble explaining it because it is very abstract. A video in terms people can understand on how the z=xy shape and geometry holds data. Put in all I have told you that has been verified." z=xy is named in public for this episode by Ken's decision; the lens registry (the method) stays withheld. Nothing is disclaimed on screen; only what is shown or measured is spoken. Ken supplied four rendered saddle images (art/saddle-single.png, saddle-in-cube.webp, saddle-lattice.png, saddle-chain-of-three.png).

| Claim as spoken | Source | Status |
|---|---|---|
| The multiplication table, each answer lifted to a height, is the saddle z = x times y: zero along both zero-edges, one diagonal up and the other down, peak at forty five degrees | the surface z=xy; Ken's framing | [Framing] for the picture; the surface is standard, saddle-shaped (hyperbolic paraboloid) |
| Nothing is stored; each height is worked out from the two coordinates, so the data is the material of the shape (grey is the rock, not paint on it) | Ken's framing | [Framing] |
| In a cube: top view 100 percent, side view a bow tie of 50 percent pinched at the centre; the pinch at tan(tilt), 0.27 at 15, 0.58 at 30, gone at 45; six orientations join edge to edge | cube.py / tests, measured 2026-11-22 | [Measured] |
| Seed and bloom: store the rule plus the residual (the edges, paint by numbers) and rebuild the field bit for bit; about 20, 79 and 5.5 times smaller than the best existing lossless method (Brotli + PNG filters) on patterned data | residual method (published, runnable); Ken's storage runs | [Measured]; method withheld, results shown |
| A product among three columns shows as a saddle; the detector read it within about 2 percent (median 1.7 over 200 tables), blind spot at the edge, and a sum did not register as a product | RESULTS-PRODUCT.md / product-detect.html | [Measured] |
| Honest limits: random data wins nothing (falls back to raw); a photograph is smaller as PNG; deriving is about 4.5 times slower than a local read and about 114 times faster than a remote fetch | Ken's runs | [Measured]; both halves stated |
| The flat table of numbers is correct, expensive, and mute; the shape answers back | Ken | [Framing] |
