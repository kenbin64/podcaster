# Music made by geometry

The studio makes its own music. There are no audio files, no samples, no loops from a library and no AI model: every note is worked out by a short program (`surface-music.js`) and played by the browser's own synthesizer as the video records.

## How it works

The instrument is a shape: the saddle surface z = x · y.

- **A point on the surface is a note.** Its height, z, is the pitch: high on the surface is a high note, low is a low note, snapped to a musical scale so it always sounds in key.
- **Where the point sits is its tone colour.** Near one axis the tone is round and soft, like a flute; near the other it is bright and edgy, like a reed or a synth. Further from the centre the tone opens up.
- **Which quadrant the point is in is its instrument.** The saddle has two ridges and two valleys. A note on the rising ridge is a bell, in the falling valley a brass synth, on the far ridge a plucked string, in the near valley a flute. The melody changes instrument as its path crosses an axis, so the timbre is read from the shape, never chosen by hand.
- **Each instrument walks its own path on the surface**, so each has its own range and colour:
  - the **bass** walks the low valley of the saddle, so it is always low and warm;
  - the **lead melody** circles the saddle; a circle over a saddle rises and falls twice per lap, which gives every phrase its rise and fall;
  - the **harmony** is played from the point perpendicular to the melody's point, a third or a sixth below, so it always comes from a different instrument than the note it harmonises;
  - the **counter line** answers the melody in the B section, an octave down on a shifted rhythm;
  - the **high notes** walk the high ridge, played as bells;
  - the **chords** are a soft pad underneath, the treble bed;
  - the **drums** keep a steady four beats to the bar, with a fill into every fourth bar.

## Why it sounds like music and not noise

- **Always four beats to the bar**, with the kick, clap and hats where a listener expects them.
- **Golden-ratio proportions.** The song's sections are Fibonacci lengths in bars (2, 8, 5, 8, 3, 8), the melody's rhythm follows the Fibonacci word (about 0.618 of the eighth notes sound), and the bells' overtone sits at the golden ratio above their pitch.
- **Repetition, so it sticks.** The melody runs A A B A. The B phrase starts a quarter turn round the circle from A, so it contrasts with A while staying in the same key.
- **Four counts that resolve.** Every phrase is four bars. The fourth bar is always the V chord and the melody's last note sits on it; the next phrase opens on the I chord with the melody on the tonic. Every phrase closes V to I, whatever the title seeded.
- **Variety, so it does not just repeat.** Each time the song goes round its loop, the melody's starting point rotates by the golden angle (a related but new phrase), the chord progression moves to the next one, the rhythm rotates, the harmony swaps between a third and a sixth, and the 80s arpeggio reverses direction. Inside one pass A A B A holds, so it is coherent; across passes nothing repeats exactly.
- **Strong beats land on chord tones**, so the melody and the chords agree.

`node test-surface-music.cjs` checks these claims on four seeded songs: four beats a bar, snare on 2 and 4, every phrase opening on the tonic, all four instrument families heard, harmony always from a different family than its melody note, passes that differ, A repeating A inside a pass, every note in range, and the same title giving the same song.

## Your own song for every video

`{music | custom | any title}` seeds the song from the title: the key, the tempo, the chord progression and where the melody starts on the surface. The same title always gives the same song; a different title gives a different one. In simple mode the **Custom** button inserts a fresh title each time you press it, so each press is a new song.

Styles: `{music | custom | title}` is the full band; `{music | custom 80s | title}` plays the same notes in a techy 80s style: driving octave bass, a sixteenth-note arpeggio, a big roomy snare and brighter synth tones.

## Rights

The music is generated, not copied: no recording, sample or melody from anyone else is used, and no AI produced it. The songs are original output of this program, so there is nothing to license or clear before you publish. One honest note: short tunes can resemble one another by coincidence, for people and programs alike, so as with any music, if a song ever reminds you strongly of a known tune, pick another title.
