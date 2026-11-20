# Music made by geometry

The studio makes its own music. There are no audio files, no samples, no loops from a library and no AI model: every note is worked out by a short program (`surface-music.js`) and played by the browser's own synthesizer as the video records.

## How it works

The instrument is a shape: the saddle surface z = x · y.

- **A point on the surface is a note.** Its height, z, is the pitch: high on the surface is a high note, low is a low note, snapped to a musical scale so it always sounds in key.
- **Where the point sits is its tone colour.** Near one axis the tone is round and soft, like a flute; near the other it is bright and edgy, like a reed or a synth. Further from the centre the tone opens up.
- **Each instrument walks its own path on the surface**, so each has its own range and colour:
  - the **bass** walks the low valley of the saddle, so it is always low and warm;
  - the **lead melody** circles the saddle; a circle over a saddle rises and falls twice per lap, which gives every phrase its rise and fall;
  - the **high notes** walk the high ridge, played as bells;
  - the **chords** are a soft pad underneath;
  - the **drums** keep a steady four beats to the bar.

## Why it sounds like music and not noise

- **Always four beats to the bar**, with the kick, clap and hats where a listener expects them.
- **Golden-ratio proportions.** The song's sections are Fibonacci lengths in bars (2, 8, 5, 8, 3, 8), the melody's rhythm follows the Fibonacci word (about 0.618 of the eighth notes sound), and the bells' overtone sits at the golden ratio above their pitch.
- **Repetition, so it sticks.** The melody runs A A B A. The B phrase starts a quarter turn round the circle from A, so it contrasts with A while staying in the same key.
- **Strong beats land on chord tones**, so the melody and the chords agree.

## Your own song for every video

`{music | custom | any title}` seeds the song from the title: the key, the tempo, the chord progression and where the melody starts on the surface. The same title always gives the same song; a different title gives a different one. In simple mode the **Custom** button inserts a fresh title each time you press it, so each press is a new song.

Styles: `{music | custom | title}` is the full band; `{music | custom 80s | title}` plays the same notes in a techy 80s style: driving octave bass, a sixteenth-note arpeggio, a big roomy snare and brighter synth tones.

## Rights

The music is generated, not copied: no recording, sample or melody from anyone else is used, and no AI produced it. The songs are original output of this program, so there is nothing to license or clear before you publish. One honest note: short tunes can resemble one another by coincidence, for people and programs alike, so as with any music, if a song ever reminds you strongly of a known tune, pick another title.
