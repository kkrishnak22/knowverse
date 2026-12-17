// What the voice says in the Box Lab lesson (the lab itself is the picture: cuboid-surface/lesson-*.js
// make it move on these words). Chapter 1, "Count the parts", of notes/mathematics/class-9/surface-area-of-a-cuboid.md.
// status: draft. The owner approved every line (the first ones on 2026-12-16, the `tool-` lines, where the voice
// shows the lab's own tools, on 2026-12-17). Each line has an `id` the lesson plays it by;
// `say` is what the voice reads (numbers spelled out), `show` joins spoken words back into written
// ones for the captions, and `keys` are the words the captions hit hard. Recorded with
// `npm run film-voice -- box-lab-lesson` into voice/en/beat-N.mp3, N being the line's place here.


export const ENGLISH_BEATS = [
  // the lines of the chapter
  { id: 'cuboid', say: 'Think of a brick, a matchbox, a shoebox, or the parcel box Amazon sends you. They are all one shape, called a cuboid. A cuboid is a box with six flat sides, and every side is a rectangle.', keys: ['cuboid', 'rectangle'] },
  { id: 'our-box', say: 'Our box is five centimetres long, three centimetres in breadth, and two centimetres high. Before we measure anything, let us count its parts.', show: [['five centimetres', '5 cm'], ['three centimetres', '3 cm'], ['two centimetres', '2 cm']], keys: ['count'] },
  { id: 'face', say: 'First, a face. A face is one flat side of the box, like the top of a matchbox.', keys: ['face', 'flat'] },
  { id: 'guess-faces', say: 'So, how many faces does a cuboid have? Take a guess. Pick a number over the box.', keys: ['guess'] },
  { id: 'faces-pairs', say: 'Here is a quick way to count them. Faces come in pairs, opposite each other. Top and bottom, front and back, left and right. Three pairs, so six faces.', keys: ['pairs', 'opposite', 'six'] },
  { id: 'tool-apart', say: 'Want to see all six faces at once? Open Take apart on the left, and press Take it apart. Every face slides out on its own. Press the same button again to put the box back together.', keys: ['apart', 'together'] },
  { id: 'faces-hide', say: 'From where you stand, you can see at most three faces. The others are at the back and underneath, but they are still faces.', keys: ['three', 'still'] },
  { id: 'tool-views', say: 'The buttons under the box turn it for you. Press Below to look up at the bottom face, and three D to come back to the usual view. You can also drag the box with your finger or mouse.', show: [['three D', '3D']], keys: ['Below', 'drag'] },
  { id: 'tap-faces', say: 'Your turn. Tap every face of the box. Drag the box to turn it and reach the hidden ones.', keys: ['every', 'drag'] },
  { id: 'edge', say: 'Now the edges. An edge is the straight line where two faces meet, like the long line along the top of a brick.', keys: ['edge', 'two'] },
  { id: 'edges-groups', say: 'Count them in groups of four. Four around the top. Four around the bottom. And four standing up between them. Four, four and four make twelve edges.', show: [['twelve', '12']], keys: ['twelve'] },
  { id: 'corner', say: 'Last, the corners. A corner is the point where three edges meet. In maths, a corner is called a vertex, and many corners are called vertices.', keys: ['three', 'vertex', 'vertices'] },
  { id: 'tool-zoom', say: 'Corners are small points. If one is hard to tap, press plus to make the box bigger, and minus to make it smaller again.', keys: ['plus', 'minus'] },
  { id: 'tap-corner', say: 'Tap any corner point, and see the three edges that meet there.', keys: ['corner'] },
  { id: 'corners-eight', say: 'A cuboid has eight corners, four at the top and four at the bottom. The textbook names them with the letters A to H.', show: [['eight', '8']], keys: ['eight'] },
  { id: 'tool-look', say: 'The letters, the lengths and the one centimetre squares are switches in Look, on the left. Press Letters to hide them, and press it again to bring them back.', show: [['one centimetre', '1 cm']], keys: ['Look', 'Letters'] },
  { id: 'tool-more', say: 'Two more tools wait on the left. Colours changes the colours of the box, and Box size and paper changes its length, breadth and height. We use them in the next chapters.', keys: ['Colours', 'size'] },
  { id: 'surface-next', say: 'So a cuboid has six faces, twelve edges and eight corners. Next, the surface area. It is the total area of all six faces, which is all the paper you need to wrap the box. And because the faces come in matching pairs, we will only need three areas.', show: [['six', '6'], ['twelve', '12'], ['eight', '8']], keys: ['surface', 'area', 'paper', 'three'] },

  // what the voice says back at the stops
  { id: 'right-six', say: 'Yes, six! Top, bottom, front, back, left and right.', keys: ['six'] },
  { id: 'wrong-4', say: 'Close. Four is only the walls around the box. A closed box also has a top and a bottom, so it is six.', keys: ['six'] },
  { id: 'wrong-5', say: 'Five is a box with no lid, like an open carton. Our box is closed, so there is one more: six.', keys: ['six'] },
  { id: 'wrong-8', say: 'Eight is the number of corners, which we count soon. The flat sides make six.', keys: ['six'] },
  { id: 'faces-done', say: 'All six! You found the hidden ones too. A face you cannot see is still a face.', keys: ['six'] },
  { id: 'faces-stuck', say: 'The faces you can still see are all counted. The rest are at the back or underneath, so drag the box to turn it.', keys: ['drag'] },
  { id: 'tool-hint', say: 'Stuck? Press Need a hint under the box, and a hand shows you the next face to tap.', keys: ['hint'] },
  { id: 'faces-show', say: 'Watch. I will turn the box for you, so the hidden faces come round to the front.' },
  { id: 'corner-done', say: 'See? Three edges meet at every corner.', keys: ['three'] },
  { id: 'corner-show', say: 'Here is corner A. One, two, three edges meet there.', keys: ['three'] },
];
