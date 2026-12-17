// Chapter 1 of the Box Lab lesson, "Count the parts": what the lab does while the voice speaks, and
// where the voice stops for the student's turn. The words are in
// played-film/films/box-lab-lesson/beats-english.js (by `id`); lesson-player.js plays this.
//
// A line is { say: id, moves: [[word, move, ...details]] }: on that spoken word the lab makes the
// move (lesson-remote.js lists them). A stop is { stop: name, ask: id, setUp, isDone, answer,
// tips }: the voice asks, then waits while the student plays the real lab. `isDone(state)` says when
// to go on, `answer(state)` which lines to say then; `tips` are said when the student is stuck
// (`when(state, idleSeconds)`); `showMe` is what "Show me" does, after saying `showMeSays`.
// `answerMoves` are the moves made while an answer, a tip or a "Show me" line is said.
// The voice uses the lab's own buttons ('press', 'show'), so a student who watched can do the same
// things the same way when they play alone; 'turn' and 'set' are quiet moves that get the lab ready.

const TOP_EDGES = ['edge:CD', 'edge:CG', 'edge:GH', 'edge:DH'];
const BOTTOM_EDGES = ['edge:AB', 'edge:BF', 'edge:EF', 'edge:AE'];
const STANDING_EDGES = ['edge:AD', 'edge:BC', 'edge:FG', 'edge:EH'];
const CORNER_A_EDGES = ['corner:A', 'edge:AB', 'edge:AD', 'edge:AE'];
const IDLE_BEFORE_A_TIP = 7; // seconds with nothing done before the voice gives a tip

/** The answer to the guess: "Yes, six" or why that number is not right. */
const answerTheGuess = (state) => [state.guessed.faces === 6 ? 'right-six' : `wrong-${state.guessed.faces}`];

export const COUNT_CHAPTER = {
  name: 'count',
  task: 'count',
  title: { en: 'Count the parts', te: 'Parts lekka' },
  answerMoves: {
    'right-six': [['Top', 'light', ['face:top']], ['bottom', 'light', ['face:bottom']], ['front', 'light', ['face:front']], ['back', 'light', ['face:back']], ['left', 'light', ['face:left']], ['right', 'light', ['face:right']]],
    'wrong-4': [['walls', 'light', ['face:front', 'face:back', 'face:left', 'face:right']], ['top', 'light', ['face:top', 'face:bottom']]],
    'wrong-5': [['one', 'light', ['face:top']]],
    'wrong-8': [['corners', 'light', ['corner:A', 'corner:B', 'corner:C', 'corner:D', 'corner:E', 'corner:F', 'corner:G', 'corner:H']], ['flat', 'clear']],
    'corner-done': [['three', 'light', CORNER_A_EDGES]],
    'faces-stuck': [['drag', 'drag', 'right']],
    'tool-hint': [['Need', 'press', 'hint']],
    'corner-show': [['A', 'light', ['corner:A']], ['three', 'light', CORNER_A_EDGES]],
  },
  items: [
    { say: 'cuboid', moves: [[0, 'start', 'count'], [0, 'turn', 'book'], ['cuboid', 'light', ['face:top', 'face:front', 'face:right']], ['rectangle', 'light', ['face:front']]] },
    { say: 'our-box', moves: [[0, 'set', 'lengths', true], ['five', 'light', ['edge:AB']], ['three', 'light', ['edge:BF']], ['two', 'light', ['edge:BC']], ['count', 'clear']] },
    { say: 'face', moves: [['face', 'light', ['face:top']], ['matchbox', 'point', 'face:top']] },
    {
      stop: 'guess-faces', ask: 'guess-faces', bar: 'lessonBarGuess',
      setUp: (lab) => lab.countThe('faces'),
      isDone: (state) => Boolean(state.guessed.faces),
      answer: answerTheGuess,
      showMe: (lab) => lab.guessFor('faces', 6),
    },
    { say: 'faces-pairs', moves: [['Top', 'light', ['face:top', 'face:bottom']], ['front', 'light', ['face:front', 'face:back']], ['left', 'light', ['face:left', 'face:right']], ['six', 'clear']] },
    { say: 'tool-apart', moves: [['six', 'clear'], ['Open', 'press', 'tool:apart'], ['press', 'press', 'apart'], ['again', 'press', 'apart']] },
    { say: 'faces-hide', moves: [[0, 'press', 'tool:apart'], ['three', 'light', ['face:top', 'face:front', 'face:right']], ['underneath', 'light', ['face:back', 'face:left', 'face:bottom']], ['still', 'clear']] },
    { say: 'tool-views', moves: [['Below', 'press', 'view:below'], ['bottom', 'light', ['face:bottom']], ['three', 'press', 'view:book'], ['three', 'clear'], ['drag', 'drag', 'right']] },
    {
      stop: 'tap-faces', ask: 'tap-faces', bar: 'lessonBarTapFaces',
      setUp: (lab) => lab.countThe('faces'),
      isDone: (state) => state.found.faces.length === 6,
      answer: () => ['faces-done'],
      tips: [
        { when: (state, idle) => idle >= IDLE_BEFORE_A_TIP && state.onlyHiddenOnesAreLeft, say: 'faces-stuck', once: true },
        { when: (state, idle) => idle >= IDLE_BEFORE_A_TIP && !state.onlyHiddenOnesAreLeft, say: 'tool-hint', once: true },
      ],
      showMe: (lab) => lab.turnToTheHiddenOnes(),
      showMeSays: 'faces-show',
    },
    { say: 'edge', moves: [[0, 'clear'], [0, 'turn', 'book'], ['edge', 'light', ['edge:GH']], ['brick', 'point', 'edge:GH']] },
    { say: 'edges-groups', moves: [['top', 'light', TOP_EDGES], ['bottom', 'light', BOTTOM_EDGES], ['standing', 'light', STANDING_EDGES], ['twelve', 'light', [...TOP_EDGES, ...BOTTOM_EDGES, ...STANDING_EDGES]]] },
    { say: 'corner', moves: [['corners', 'clear'], ['three', 'light', CORNER_A_EDGES]] },
    { say: 'tool-zoom', moves: [['corners', 'clear'], ['plus', 'press', 'zoom:bigger'], ['minus', 'press', 'zoom:smaller']] },
    {
      stop: 'tap-corner', ask: 'tap-corner', bar: 'lessonBarTapCorner',
      setUp: (lab) => lab.countThe('corners', { withoutAGuess: true }),
      isDone: (state) => state.found.corners.length > 0,
      answer: () => ['corner-done'],
      showMe: (lab) => lab.tapFor('corner', 'A'),
      showMeSays: 'corner-show',
    },
    { say: 'corners-eight', moves: [['eight', 'set', 'letters', true], ['top', 'light', ['corner:C', 'corner:D', 'corner:G', 'corner:H']], ['bottom', 'light', ['corner:A', 'corner:B', 'corner:E', 'corner:F']]] },
    { say: 'tool-look', moves: [[0, 'clear'], [0, 'set', 'letters', true], ['Look', 'press', 'tool:look'], ['Letters#2', 'press', 'switch:letters', false], ['again', 'press', 'switch:letters', true]] },
    { say: 'tool-more', moves: [[0, 'press', 'tool:look'], ['Colours', 'show', 'tool:colours'], ['size', 'show', 'tool:size']] },
    { say: 'surface-next', moves: [['six', 'light', ['face:top', 'face:front', 'face:right']], ['wrap', 'clear'], ['pairs', 'light', ['face:top', 'face:bottom']]] },
  ],
};
