// The film "Surface area of a cuboid", a 30-second overview of notes/mathematics/class-9/surface-area-of-a-cuboid.md:
// the box and its twin faces, the net, then the formula on the textbook's 5 × 3 × 2 box. status: draft.
// `say` is what the voice reads (letters and numbers spelled out); `show` lists spoken words the
// captions join back into one written word; `keys` are the words the captions hit hard.

const SIXTY_TWO = ['sixty two square centimetres', '62 cm²'];

export const ENGLISH_BEATS = [
  { title: 'Six faces, three twins', say: 'A cuboid is a box shape, like a brick or a tiffin box. It has six flat faces, and they come in three twin pairs: top and bottom, front and back, and left and right.', keys: ['six', 'twin'] },
  { title: 'The net', say: 'Now cut along seven edges and lay it flat. This is called a net, and its area is the surface area of the box.', keys: ['net', 'surface'] },
  { title: 'The formula', say: 'Each pair counts twice, so the total surface area is two times, L B plus B H plus H L. For our box, five by three by two, that makes sixty two square centimetres.', show: [SIXTY_TWO], keys: ['twice', 'total'] },
];
