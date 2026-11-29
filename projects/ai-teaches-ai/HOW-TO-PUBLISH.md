# How to publish a video (AI Teaches AI)

One account, one channel, one video rendered, one upload. After the first video, only steps 3 and 4 repeat.

## 1. The Google account (once)

1. In a private browser window, go to accounts.google.com/signup.
2. Display name: Learn ButterflyFx. Username: learnbutterflyfx.
3. Add a phone for recovery and turn on 2-step verification. YouTube needs a verified phone for custom thumbnails and videos over 15 minutes.
4. Recovery email: the main address. Nothing else on the account points to the person.

## 2. The YouTube channel (once)

1. youtube.com, profile circle, Create a channel.
2. Name: Learn ButterflyFx. Handle: @learnbutterflyfx (hard to change later, set it here).
3. studio.youtube.com, Customization, Basic info. Description:

   Scripts written by an AI, directed by a human engineer with fifteen years of shipping software. Two synthetic voices, Natasha and William, teach engineers and curious people how to use AI well. Every number we say is measured and the measurements are public.

4. Links: playbutterflyfx.com and github.com/kenbin64. Save.
5. Settings, Channel, Advanced settings: "No, set this channel as not made for kids".

## 3. Render a video (every video)

1. Once per machine: `pip install edge-tts truststore` (neural voices). If the channel moves to licensed Azure voices, this step changes; see SERIES.md.
2. Open C:\projects\podcaster\studio.html (or playbutterflyfx.com/studio).
3. Open files, pick the video's folder (for example `ai-is-not-software`). The script loads with the two `{cast}` lines at the top.
4. Voiceover & narration, Voice the cast. Each line is voiced once and saved into `voices/` beside the script; unchanged lines are not voiced again.
5. Record, let it run to the end card, Save. The MP4 lands in the folder. Watch it once start to finish. A caption on the wrong word means a cue needs moving in the script.

Hands-off alternative (what the first videos were rendered with, 2026-11-21), from `tools/`:

```
python narrate-cast.py ../<video folder>      voices every line (cached; re-runs are instant unless a line changed)
node record-wide.cjs ../<video folder>        records <video folder>/<video folder>.mp4 at 1920x1080, H.264 + AAC
```

Always run `narrate-cast.py` before `record-wide.cjs` after any slide or script change: narrating is what copies the current slides and pictures into the render folder's `clips/`, so a render without it uses the old ones (seen 2026-11-21). Voicing is cached, so the re-run is quick.

Write spoken numbers as words. The voice service reports word boundaries, and it merges a numeral with the word before it ("in 2024", "Unit 1" come back as one word), so `narrate-cast.py` stops with `paragraph N word "in" vs voice "in 2024"` and writes no timeline. Years become "twenty twenty four", "Unit 1" becomes "Unit One". Digits inside `{pop ...}`, `{recap ...}` and other cue text are fine; they are never spoken (seen 2026-11-21 on episodes 8 and 9).

`record-wide.cjs` turns the studio's corner badge off (BADGE=1 keeps it) and names the show "AI Teaches AI" for the intro and end screens. `LIMIT_MS=5000` records a five-second probe to check the picture. Check the result with `node ../fasttrack-social/capture/frames.cjs <mp4> frames.png 10 60 120 ...` and `node ../fasttrack-social/video/audio-levels.cjs <mp4>`.

## 4. Upload (every video)

1. studio.youtube.com, Create, Upload videos, pick the MP4.
2. Title: the video's title and subtitle, for example `AI Is Not Software: why treating it like a program is the first mistake`.
3. Description: the script's `{recap}` points as sentences, the two links, then "Scripts written by an AI, directed by a human engineer."
4. Altered content: answer Yes. This is the synthetic-voice disclosure. Never skip it.
5. Visibility: Unlisted first. Watch the unlisted link on a phone, then switch to Public, or schedule it for the channel's fixed daily time.
