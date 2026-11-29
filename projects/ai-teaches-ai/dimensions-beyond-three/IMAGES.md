# Pictures for episode 10: Dimensions (for Ken to make, 2026-11-22)

Ken: "lists are not as good as illustration, give me a list of images and I will go make them; a sprite sheet is
best, but give the image AI descriptions of each one, and the dimensions so it gets the screen right."

## Size, and where the slide hides things

Every picture lands full frame on a slide of **1920 x 1080 pixels (16:9, landscape)**. The slide shows the picture
from 230 pixels down (the top band is the caption zone), cropped to fill, so:

- Make each picture **1920 x 1080** (or the largest 16:9 the tool offers; 1792 x 1024 is fine, it is scaled).
- Keep the subject in the **lower four fifths** (nothing important in the top 230 pixels).
- Keep the subject in the **left two thirds**: the three hosts sit in a small window at the middle right.
- Dark navy background (#0b1020 to #1b2a5a) with warm orange and teal accents, so the pictures match the deck.

**Sprite sheet or single pictures.** A sheet keeps the style the same across all nine, which is the reason to use
one. The catch is pixels: a sheet made at 1920 x 1080 gives nine panels of 640 x 360, which is blurry at full
frame. So: if the tool can make **3840 x 2160 (4K)**, make two sheets of **2 x 2** panels (each panel 1920 x 1080,
full quality) plus one single picture; if the tool tops out at 1920 x 1080, make the nine **one at a time** and
paste the same style line at the top of every prompt. Either way, name the files as below and drop them in
`C:\projects\podcaster\projects\ai-teaches-ai\art\`; I cut a sheet into its panels and wire them in.

**Style line to paste first, every time:** "Pixar-style 3D illustration, warm workshop lighting, deep navy
background, orange and teal accents, clean and uncluttered, no text, no letters, no numbers anywhere in the
image, 16:9 landscape, the subject in the lower left two thirds of the frame."

## The nine pictures

Each one is named, then its description for the image AI, then the line it plays under.

1. **dim-01-rule.png: the rule.** Two wooden rulers joined at a corner at exactly ninety degrees, standing on a
   dark table; a small robot dog (white and cream, big blue glowing eyes, holding a checklist) looks straight
   along one ruler so that the other ruler is seen end-on as a single dot. Plays under: "A dimension is a
   direction at right angles to every direction you already have. And each direction sees the others as a
   single point."

2. **dim-02-fence.png: linear, additive.** A corner of a garden fence: one run of three metres of wooden fence
   meets a second run of four metres at a square corner post; a tape measure lies along both runs; a friendly
   robot (round white body, blue visor face) holds the tape at the corner. Open ground, nothing built yet.
   Plays under: "three metres of fence along the length and four along the width is seven metres of fence."

3. **dim-03-tiles.png: the plane.** A robot tiler kneeling on a floor, laying square tiles in a neat grid four
   tiles across and three tiles deep (twelve tiles, countable), with a line of tiles just set and the next row
   going in; a chalk line along the length and another along the width. Plays under: "Lay the width along the
   length, step by step: a line of widths. That is a plane."

4. **dim-04-boxes.png: the volume.** A warehouse pallet stacked with identical boxes, four long by three deep by
   two high (twenty four boxes, countable), the top layer being placed by a robot with a forklift; the lower
   layer complete. Plays under: "Stack planes and you have a volume. Four by three by two: twenty four boxes."

5. **dim-05-fourth.png: the fourth.** Three things on one dark table, left to right: a set of Russian nesting
   dolls opened and lined up by size; two tall mirrors facing each other with a small robot between them
   reflected many times down an endless corridor; a wireframe tesseract (a glowing cube inside a cube with the
   matching corners joined by lines) floating above the table. Plays under: "The fourth is still a line: a line
   of whole volumes ... like a Russian doll ... two mirrors face to face ... the tesseract."

6. **dim-06-vantage.png: the same ground, three heights.** One wide scene in three bands from left to right: a
   figure standing on flat ground with a flat horizon; the same figure on a hilltop looking out over a wide
   vista of fields and a town; the same figure in a small spacecraft window looking down at the Earth as a blue
   sphere. The ground is the same ground in all three. Plays under: "Standing on the ground ... Climb a hundred
   metres ... Go to orbit and the same ground is a sphere."

7. **dim-07-car-ladder.png: the car ladder.** A zoom-out chain in six steps across the picture, each step a small
   framed vignette joined by arrows: a single bolt; a car engine part made of such bolts; a whole car; a row of
   parked cars; a parking lot grid of cars seen from above; a multi-storey car park seen from the street with
   the city block around it. Plays under: "A car has many parts ... A row of cars is a length. A parking lot is
   a grid of cars ... A multi level car park is a volume of cars ... a single object on a city block."

8. **dim-08-corner.png: the corner.** A long high wall in a dark street, a small robot walking along it with
   only forward and back to go; the wall ends at a sharp corner just ahead; around the corner, lit in warm
   light, a whole new street opens at right angles that the robot could not see from along the wall. Plays
   under: "Walk along a wall ... pivot ninety degrees, and you are travelling a direction that was there all
   along."

9. **dim-09-recap.png: remember.** The three hosts (pink-eared robot Natasha, teal-eared robot William, the robot
   dog Puppy with its checklist) at their desk in the workshop, with four small glowing objects floating in a
   row above the desk: a straight stick, a tiled square, a stack of boxes, and a tiny planet. No words. Plays
   under: "Wrap it. ... Linear ones add. Spatial ones multiply ... A view adds one."

## Landed (2026-11-22, late)

Ken made four pictures at 1024 x 572: two 2 x 2 sheets (spritesheet_dimensions.png: rule, fence, tiles, boxes;
spritesheet_object_dimensions.png: fourth, vantage, car ladder, corner) and two singles (time.png, a film strip of
whole scenes toward a projector, used for "And time is exactly this"; dimenstions.png, the hosts with the four
floating objects, used for the recap). Cut into art/dim-01 to dim-09 plus dim-05b-time. The sheet panels are
512 x 286, which the slide stretches almost four times to fill 1920 x 850, so they are soft at full frame; if
the tool can make each panel at 1920 x 1080 on its own, drop the files in art/ under the same names and the
render is one command. The two singles at 1024 x 572 are acceptable.

## What happens when they land

Each picture goes on first, at the start of its paragraph; the drawn figure (tiles, boxes, panels, with the
numbers) follows on the sentence with the numbers, so the illustration sets the scene and the figure shows the
count. The rule and recap pictures replace the two list slides. Then: voice is already made, so the render is
one command.
