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
