// English and Telugish words for the Space Diagonal Explorer (kv-cuboid-diagonal).
// Telugish keeps maths terms (diagonal, triangle, hypotenuse, cuboid, space diagonal) in English
// and names every object directly instead of pointing back.

export const DIAGONAL_WORDS = {
  en: {
    stageBase: '1 · Base triangle',
    stageSpace: '2 · Space diagonal',
    stageExplore: '3 · Faces & rod fit',
    pictureLabel: 'Translucent cuboid with corners A to H showing interior triangles and diagonals. Drag to rotate.',
    dragHint: 'Drag the cuboid to rotate and inspect inside.',
    turnBack: 'Reset view',
    xrayOn: 'X-ray walls: ON',
    xrayOff: 'X-ray walls: OFF',
    length: 'Length (l)',
    breadth: 'Breadth (b)',
    height: 'Height (h)',
    stepLabels: ['1 · Picture', '2 · Number', '3 · Symbol', '4 · Factor'],
    prevStep: 'Previous',
    nextStep: 'Next',

    baseIntro: 'To cross the cuboid diagonally from A to G, first cross the flat floor from A to F. Look at right triangle ABF on the bottom face.',
    baseTakeaway: (dBase, sq) => `Floor diagonal AF = √${sq} ≈ ${dBase} cm. Next, stand a vertical triangle on top of AF!`,
    toStageSpace: 'Next: build the vertical triangle',

    spaceIntro: 'Now stand vertical triangle AFG straight up from floor diagonal AF to top corner G. Because FG is vertical, ∠AFG is 90°.',
    spaceTakeaway: (dSpace, sq) => `Space diagonal AG = √${sq} ≈ ${dSpace} cm. This is the longest straight line inside the cuboid.`,
    toStageExplore: 'Next: compare diagonals & test a rod',

    exploreIntro: 'Compare all three face diagonals with the space diagonal D, then test whether a rigid rod fits inside the box.',
    toggleFacesTitle: 'Toggle face diagonals vs space diagonal',
    faceNames: {
      base: 'Floor face ABFE (AF)',
      front: 'Front face ABCD (AC)',
      side: 'Left face AEHD (AH)',
    },
    spaceLabel: 'Space diagonal AG (D)',
    rodTitle: 'Will the rod fit inside?',
    rodLabel: 'Rod length',
    rodFits: (rod, max) => `Fits cleanly! ${rod} cm ≤ ${max} cm (longest space diagonal).`,
    rodPokes: (rod, max, extra) => `Too long — pokes out by ${extra} cm! (${rod} cm > ${max} cm max diagonal).`,
  },
  te: {
    stageBase: '1 · Base triangle',
    stageSpace: '2 · Space diagonal',
    stageExplore: '3 · Faces & rod fit',
    pictureLabel: 'A nunchi H varaku corners unna translucent cuboid. Lopala triangles mariyu diagonals chudadaniki drag chesi tippandi.',
    dragHint: 'Cuboid ni drag chesi tippandi, lopala triangles chudandi.',
    turnBack: 'Mundu view ki pettandi',
    xrayOn: 'X-ray walls: ON',
    xrayOff: 'X-ray walls: OFF',
    length: 'Length (l)',
    breadth: 'Breadth (b)',
    height: 'Height (h)',
    stepLabels: ['1 · Picture', '2 · Number', '3 · Symbol', '4 · Factor'],
    prevStep: 'Venakki',
    nextStep: 'Munduku',

    baseIntro: 'A nunchi G varaku diagonally vellalante, mundu floor meeda A nunchi F varaku vellali. Kinda face meeda right triangle ABF chudandi.',
    baseTakeaway: (dBase, sq) => `Floor diagonal AF = √${sq} ≈ ${dBase} cm. Ippudu AF meeda oka vertical triangle nilabedadam!`,
    toStageSpace: 'Next: vertical triangle chudandi',

    spaceIntro: 'Ippudu floor diagonal AF meeda nunchi paina corner G varaku vertical triangle AFG nilabettandi. FG niluvuga untundi kabatti ∠AFG = 90°.',
    spaceTakeaway: (dSpace, sq) => `Space diagonal AG = √${sq} ≈ ${dSpace} cm. Cuboid lopala saripoye atipodavaina straight line ide.`,
    toStageExplore: 'Next: face diagonals & rod test',

    exploreIntro: 'Moodu face diagonals ni space diagonal D tho compare chesi, oka straight rod box lopala padutundo ledo test cheyyandi.',
    toggleFacesTitle: 'Face diagonals mariyu space diagonal ni toggle cheyyandi',
    faceNames: {
      base: 'Floor face ABFE (AF)',
      front: 'Front face ABCD (AC)',
      side: 'Left face AEHD (AH)',
    },
    spaceLabel: 'Space diagonal AG (D)',
    rodTitle: 'Rod box lopala padutunda?',
    rodLabel: 'Rod podavu',
    rodFits: (rod, max) => `Sarigga padutundi! ${rod} cm ≤ ${max} cm (goppadi space diagonal).`,
    rodPokes: (rod, max, extra) => `Rod podavu ekkuva — ${extra} cm bayatiki poduchukoni vastundi! (${rod} cm > ${max} cm).`,
  },
};
