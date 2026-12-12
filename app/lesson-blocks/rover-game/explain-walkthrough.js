// "Explain": a teacher's walk-through of the idea behind each mission. The guide cursor moves to
// what it is talking about (the rover, the commands, the program, the flag…), the spotlight
// highlights it, and a recorded voice explains. `en` and `te` are the captions; `en` is also what
// the English voice reads (npm run voice -- --game). `say` is what the Telugu voice reads
// (npm run voice -- --game --te): the `te` caption in Telugu script, because the voice cannot read
// Telugu in English letters. Change `say` whenever `te` changes. Each mission teaches one part of the definition the game builds:
// "Programming is writing instructions, step by step, in a language a computer understands,
// so it can solve a problem on its own."
//
// `at` names what to point at: rover, goal, sample, rock (the first one), palette, pool,
// program (the program list or code box), run, telemetry, definition.
//
// Status: draft, written by Claude, to be reviewed by the owner (like lesson text).

export const TEACH = [
  // Mission 1 · instructions
  [
    { at: 'rover', en: 'Meet the rover. It is a machine, just like a computer. On its own it does nothing at all. It waits to be told exactly what to do.', te: 'Rover ni choodu. Idi oka machine, computer laaga. Tanantata adi emi cheyyadu. Exact ga em cheyyalo cheppe varaku wait chestundi.', say: 'రోవర్ ని చూడు. ఇది ఒక మెషిన్, కంప్యూటర్ లాగా. తనంతట తాను అది ఏమీ చెయ్యదు. ఎగ్జాక్ట్ గా ఏం చెయ్యాలో చెప్పే వరకు వెయిట్ చేస్తుంది.' },
    { at: 'palette', en: 'These are the only words it understands: forward, left and right. Each one is an instruction: one small, exact action.', te: 'Rover ki ardham ayye words ivi matrame: forward, left, right. Prathi okkati oka instruction: oka chinna, exact pani.', say: 'రోవర్ కి అర్థం అయ్యే వర్డ్స్ ఇవి మాత్రమే: ఫార్వర్డ్, లెఫ్ట్, రైట్. ప్రతి ఒక్కటి ఒక ఇన్‌స్ట్రక్షన్: ఒక చిన్న, ఎగ్జాక్ట్ పని.' },
    { at: 'program', en: 'Your program is the list of instructions you build here. A program is not magic. It is simply instructions, written down in order.', te: 'Nee program ante nuvvu ikkada build chese instructions list. Program magic kaadu. Adi kevalam order lo raasina instructions.', say: 'నీ ప్రోగ్రామ్ అంటే, నువ్వు ఇక్కడ బిల్డ్ చేసే ఇన్‌స్ట్రక్షన్స్ లిస్ట్. ప్రోగ్రామ్ మ్యాజిక్ కాదు. అది కేవలం ఆర్డర్ లో రాసిన ఇన్‌స్ట్రక్షన్స్.' },
    { at: 'goal', en: 'The goal is this flag. The rover cannot see it, and it does not know where it is. You have to plan every step that gets it there.', te: 'Goal ee flag. Rover flag ni choodaledu, flag ekkada undo kuda rover ki teliyadu. Akkadiki teesukelle prathi step nuvve plan cheyyali.', say: 'గోల్ ఈ ఫ్లాగ్. రోవర్ ఫ్లాగ్ ని చూడలేదు, ఫ్లాగ్ ఎక్కడ ఉందో కూడా రోవర్ కి తెలియదు. అక్కడికి తీసుకెళ్ళే ప్రతి స్టెప్ నువ్వే ప్లాన్ చెయ్యాలి.' },
    { at: 'definition', en: 'This sentence is what programming means. Each mission fills in one part of it. This mission teaches the first part: programming is writing instructions.', te: 'Programming ante enti ani ee sentence cheptundi. Prathi mission ee sentence lo oka part ni fill chestundi. Ee mission modati part nerpistundi: programming ante instructions raayadam.', say: 'ప్రోగ్రామింగ్ అంటే ఏంటి అని ఈ సెంటెన్స్ చెప్తుంది. ప్రతి మిషన్ ఈ సెంటెన్స్ లో ఒక పార్ట్ ని ఫిల్ చేస్తుంది. ఈ మిషన్ మొదటి పార్ట్ నేర్పిస్తుంది: ప్రోగ్రామింగ్ అంటే ఇన్‌స్ట్రక్షన్స్ రాయడం.' },
    { at: 'run', turn: true, en: 'Now it is your turn. Add commands to your program, then press Run. The steps are on the screen.', te: 'Ippudu nee vanthu. Nee program lo commands add chesi, Run nokku. Steps screen meeda unnayi.', say: 'ఇప్పుడు నీ వంతు. నీ ప్రోగ్రామ్ లో కమాండ్స్ యాడ్ చేసి, రన్ నొక్కు. స్టెప్స్ స్క్రీన్ మీద ఉన్నాయి.' },
  ],
  // Mission 2 · step by step
  [
    { at: 'pool', en: 'Here are the right instructions, already chosen for you. But they are mixed up, and that is the whole problem.', te: 'Ikkada correct instructions unnayi, neeku already ichesam. Kaani avi kalisipoyayi, problem antha ade.', say: 'ఇక్కడ కరెక్ట్ ఇన్‌స్ట్రక్షన్స్ ఉన్నాయి, నీకు ఆల్రెడీ ఇచ్చేశాం. కానీ అవి కలిసిపోయాయి, ప్రాబ్లమ్ అంతా అదే.' },
    { at: 'program', en: 'A computer runs instructions one at a time, from the top, in exactly the order they are written. It never rearranges them for you.', te: 'Computer instructions ni okkokkati ga, paina nunchi, raasina exact order lone run chestundi. Neekosam vaatini eppudu maarchadu.', say: 'కంప్యూటర్ ఇన్‌స్ట్రక్షన్స్ ని ఒక్కొక్కటి గా, పైనుంచి, రాసిన ఎగ్జాక్ట్ ఆర్డర్ లోనే రన్ చేస్తుంది. నీకోసం వాటిని ఎప్పుడూ మార్చదు.' },
    { at: 'rover', en: 'Watch which way the rover faces. Turning right and then going forward ends somewhere completely different from going forward and then turning right.', te: 'Rover e vaipu choostundo gamaninchu. Right tirigi forward vellatam, forward velli right tiragatam, rendu poorthiga vere chotlaki teesukeltayi.', say: 'రోవర్ ఏ వైపు చూస్తుందో గమనించు. రైట్ తిరిగి ఫార్వర్డ్ వెళ్ళటం, ఫార్వర్డ్ వెళ్ళి రైట్ తిరగటం, రెండూ పూర్తిగా వేరే చోట్లకి తీసుకెళ్తాయి.' },
    { at: 'goal', en: 'Same instructions, different order, different result. Before you place each one, picture the rover moving through that step.', te: 'Ade instructions, vere order, vere result. Prathi instruction pette mundu, rover aa step lo ela kadulutundo oohinchu.', say: 'అదే ఇన్‌స్ట్రక్షన్స్, వేరే ఆర్డర్, వేరే రిజల్ట్. ప్రతి ఇన్‌స్ట్రక్షన్ పెట్టే ముందు, రోవర్ ఆ స్టెప్ లో ఎలా కదులుతుందో ఊహించు.' },
    { at: 'definition', en: 'That is the second part of the definition: instructions, step by step. The order is part of the program.', te: 'Idi definition lo rendo part: instructions, step by step. Order kuda program lo bhaagame.', say: 'ఇది డెఫినిషన్ లో రెండో పార్ట్: ఇన్‌స్ట్రక్షన్స్, స్టెప్ బై స్టెప్. ఆర్డర్ కూడా ప్రోగ్రామ్ లో భాగమే.' },
    { at: 'run', turn: true, en: 'Now it is your turn. Put the commands in order, then press Run. The steps are on the screen.', te: 'Ippudu nee vanthu. Commands ni order lo petti, Run nokku. Steps screen meeda unnayi.', say: 'ఇప్పుడు నీ వంతు. కమాండ్స్ ని ఆర్డర్ లో పెట్టి, రన్ నొక్కు. స్టెప్స్ స్క్రీన్ మీద ఉన్నాయి.' },
  ],
  // Mission 3 · in a language a computer understands
  [
    { at: 'program', en: 'This time you type the program. The message says, go to the flag, in plain English. To us, that is perfectly clear.', te: 'Ee saari program nuvve type chestav. Message plain English lo, go to the flag, ani undi. Manaki adi poorthiga ardham avutundi.', say: 'ఈ సారి ప్రోగ్రామ్ నువ్వే టైప్ చేస్తావ్. మెసేజ్ ప్లెయిన్ ఇంగ్లీష్ లో, గో టు ద ఫ్లాగ్, అని ఉంది. మనకి అది పూర్తిగా అర్థం అవుతుంది.' },
    { at: 'program', en: 'But the rover does not understand English. A computer only understands a programming language: a small set of words, with exact spelling and rules.', te: 'Kaani rover ki English ardham kaadu. Computer ki programming language matrame ardham avutundi: konni words, exact spelling, rules tho.', say: 'కానీ రోవర్ కి ఇంగ్లీష్ అర్థం కాదు. కంప్యూటర్ కి ప్రోగ్రామింగ్ లాంగ్వేజ్ మాత్రమే అర్థం అవుతుంది: కొన్ని వర్డ్స్, ఎగ్జాక్ట్ స్పెల్లింగ్, రూల్స్ తో.' },
    { at: 'palette', en: 'The rover\'s language has three commands: forward, left and right, each with brackets, one per line. Forward with a three inside the brackets moves three squares.', te: 'Rover language lo moodu commands unnayi: forward, left, right. Prathi command ki brackets untayi, line ki oka command. Brackets lo three unna forward moodu squares kadulutundi.', say: 'రోవర్ లాంగ్వేజ్ లో మూడు కమాండ్స్ ఉన్నాయి: ఫార్వర్డ్, లెఫ్ట్, రైట్. ప్రతి కమాండ్ కి బ్రాకెట్స్ ఉంటాయి, లైన్ కి ఒక కమాండ్. బ్రాకెట్స్ లో త్రీ ఉన్న ఫార్వర్డ్, మూడు స్క్వేర్స్ కదులుతుంది.' },
    { at: 'program', en: 'One wrong letter, a missing bracket, or a capital letter, and the computer stops. It does not guess what you meant. Python works the same way.', te: 'Okka letter tappu, okka bracket miss, leda capital letter unna, computer aagipotundi. Nuvvu em anukunnavo adi guess cheyyadu. Python kuda alaage pani chestundi.', say: 'ఒక్క లెటర్ తప్పు, ఒక్క బ్రాకెట్ మిస్, లేదా క్యాపిటల్ లెటర్ ఉన్నా, కంప్యూటర్ ఆగిపోతుంది. నువ్వు ఏం అనుకున్నావో అది గెస్ చెయ్యదు. పైథాన్ కూడా అలాగే పని చేస్తుంది.' },
    { at: 'definition', en: 'That is the third part: instructions, step by step, in a language a computer understands.', te: 'Idi moodo part: instructions, step by step, computer ki ardham ayye language lo.', say: 'ఇది మూడో పార్ట్: ఇన్‌స్ట్రక్షన్స్, స్టెప్ బై స్టెప్, కంప్యూటర్ కి అర్థం అయ్యే లాంగ్వేజ్ లో.' },
    { at: 'run', turn: true, en: 'Now it is your turn. Press Run once to see what happens, then type the rover\'s words. The steps are on the screen.', te: 'Ippudu nee vanthu. Okkasari Run nokki em jarugutundo choodu, tarvata rover words type cheyyi. Steps screen meeda unnayi.', say: 'ఇప్పుడు నీ వంతు. ఒక్కసారి రన్ నొక్కి ఏం జరుగుతుందో చూడు, తర్వాత రోవర్ వర్డ్స్ టైప్ చెయ్యి. స్టెప్స్ స్క్రీన్ మీద ఉన్నాయి.' },
  ],
  // Mission 4 · so it can solve a problem on its own
  [
    { at: 'rover', en: 'Mars is so far away that a signal takes about twenty minutes to reach it. There is no way to steer the rover live.', te: 'Mars entha dooram ante, signal cheradaniki daadapu iravai nimishaalu padutundi. Rover ni live ga steer cheyyadam kudaradu.', say: 'మార్స్ ఎంత దూరం అంటే, సిగ్నల్ చేరడానికి దాదాపు ఇరవై నిమిషాలు పడుతుంది. రోవర్ ని లైవ్ గా స్టీర్ చెయ్యడం కుదరదు.' },
    { at: 'run', en: 'Once you press Transmit, the program runs on its own. You cannot pause it, change it, or stop it.', te: 'Okkasari Transmit nokkaka, program tanantata run avutundi. Run avutunna program ni pause cheyyalevu, maarchalevu, aapalevu.', say: 'ఒక్కసారి ట్రాన్స్‌మిట్ నొక్కాక, ప్రోగ్రామ్ తనంతట తానే రన్ అవుతుంది. రన్ అవుతున్న ప్రోగ్రామ్ ని పాజ్ చెయ్యలేవు, మార్చలేవు, ఆపలేవు.' },
    { at: 'rock', en: 'So the thinking happens first. Plan the whole route around these rocks, step by step, before anything runs.', te: 'Anduke aalochana mundu jarugutundi. Edi run avvakamunde, ee rocks chuttu motham route ni step by step plan cheyyi.', say: 'అందుకే ఆలోచన ముందు జరుగుతుంది. ఏది రన్ అవ్వకముందే, ఈ రాక్స్ చుట్టూ మొత్తం రూట్ ని స్టెప్ బై స్టెప్ ప్లాన్ చెయ్యి.' },
    { at: 'goal', en: 'Programmers do this all the time. They run the program in their head and predict where it will end up. Then the computer carries it out without them.', te: 'Programmers eppudu ide chestaru. Program ni manasulo run chesi, adi ekkada aagutundo predict chestaru. Tarvata vaallu lekunda computer aa program ni run chestundi.', say: 'ప్రోగ్రామర్స్ ఎప్పుడూ ఇదే చేస్తారు. ప్రోగ్రామ్ ని మనసులో రన్ చేసి, అది ఎక్కడ ఆగుతుందో ప్రెడిక్ట్ చేస్తారు. తర్వాత వాళ్ళు లేకుండా కంప్యూటర్ ఆ ప్రోగ్రామ్ ని రన్ చేస్తుంది.' },
    { at: 'definition', en: 'That completes the definition. Programming is writing instructions, step by step, in a language a computer understands, so it can solve a problem on its own.', te: 'Ikkadito definition poorthi ayyindi. Programming ante, computer ki ardham ayye language lo, instructions ni step by step raayadam, adi tanantata problem solve cheyyagaligelaa.', say: 'ఇక్కడితో డెఫినిషన్ పూర్తి అయ్యింది. ప్రోగ్రామింగ్ అంటే, కంప్యూటర్ కి అర్థం అయ్యే లాంగ్వేజ్ లో, ఇన్‌స్ట్రక్షన్స్ ని స్టెప్ బై స్టెప్ రాయడం, అది తనంతట తానే ప్రాబ్లమ్ సాల్వ్ చెయ్యగలిగేలా.' },
    { at: 'run', turn: true, en: 'Now it is your turn. Plan the whole route, then press Transmit. The steps are on the screen.', te: 'Ippudu nee vanthu. Motham route plan chesi, transmit nokku. Steps screen meeda unnayi.', say: 'ఇప్పుడు నీ వంతు. మొత్తం రూట్ ప్లాన్ చేసి, ట్రాన్స్‌మిట్ నొక్కు. స్టెప్స్ స్క్రీన్ మీద ఉన్నాయి.' },
  ],
];

// "The idea": what Explain teaches first, before it points at anything on screen. Built on what
// research says keeps learners watching and learning (see docs/learn-plan.md, "Explain"):
//   • open with a problem, not a definition (a hook), and let the player guess before any answer;
//   • voice + moving pictures, with only the key word on screen (no paragraph to read);
//   • show it on the real thing (the 3D rover), then let the player predict and check.
// Each beat names a `scene` (app/lesson-blocks/rover-game/idea-explainer.js), a short `title` for the chapter list, what is
// said (`en`, `te` captions; `say` for the Telugu voice, as above), and what is shown:
//   headline  two short lines that slam in (the hook)        key   the one word to remember
//   shot      camera: 'close' on the rover, 'follow' it, 'wide' (the whole map)
//   cards / cmds   instruction cards and what the rover does     lines  rover code typed out
//   mark      ring the square where it stopped                   panel  'exact' (spelling rows)
//   try       kind 'guess' (any answer goes on, each with its `why`), 'pick' (one right answer),
//             or 'map' (tap the square where the rover will stop; `setup` is replayed first,
//             then `cmds` run, and `answer` is the square).
// Missions 1–3 play on the real rover and never solve the mission (like the how-to-play demos).
// Status: draft, written by Claude, to be reviewed by the owner.

export const IDEA = [
  // Mission 1 · instructions
  [
    {
      scene: 'hook', shot: 'close', title: { en: 'The problem', te: 'Problem' },
      headline: { en: ['Our rover won’t move.', 'Can you fix it?'], te: ['Mana rover kadalatledu.', 'Nuvvu fix cheyyagalava?'] },
      en: 'We have a problem. Our rover on Mars will not move. Can you work out why?',
      te: 'Oka problem undi. Mars meeda mana rover kadalatledu. Enduko kanukkogalava?',
      say: 'ఒక ప్రాబ్లమ్ ఉంది. మార్స్ మీద మన రోవర్ కదలట్లేదు. ఎందుకో కనుక్కోగలవా?',
    },
    {
      scene: 'guess', shot: 'close', title: { en: 'Your guess', te: 'Nee guess' },
      en: 'What do you think it needs? Tap your guess.', te: 'Rover ki em kaavalo guess cheyyi. Nee answer ni nokku.', say: 'రోవర్ కి ఏం కావాలో గెస్ చెయ్యి. నీ ఆన్సర్ ని నొక్కు.',
      try: {
        kind: 'guess',
        options: [
          { id: 'battery', en: 'A bigger battery', te: 'Pedda battery', why: { en: 'Good thinking, but its battery is full.', te: 'Manchi aalochana, kaani battery full ga undi.' } },
          { id: 'told', en: 'Someone to tell it what to do', te: 'Em cheyyalo cheppe vallu', ok: true, why: { en: 'Spot on. Let us see why.', te: 'Correct. Enduko chuddam.' } },
          { id: 'time', en: 'More time', te: 'Inka time', why: { en: 'It could wait forever. Something else is missing.', te: 'Adi eppatiki wait chestune untundi. Inkedo miss ayyindi.' } },
        ],
      },
    },
    {
      scene: 'word', shot: 'close', title: { en: 'Instructions', te: 'Instructions' }, key: { en: 'INSTRUCTIONS', te: 'INSTRUCTIONS' },
      en: 'A computer never does anything on its own. It waits for instructions: small, exact steps that tell it what to do.',
      te: 'Computer tanantata eppudu emi cheyyadu. Instructions kosam wait chestundi: em cheyyalo cheppe chinna, exact steps.',
      say: 'కంప్యూటర్ తనంతట తాను ఎప్పుడూ ఏమీ చెయ్యదు. ఇన్‌స్ట్రక్షన్స్ కోసం వెయిట్ చేస్తుంది: ఏం చెయ్యాలో చెప్పే చిన్న, ఎగ్జాక్ట్ స్టెప్స్.',
    },
    {
      scene: 'act', shot: 'follow', title: { en: 'Watch it', te: 'Choodu' }, cards: ['forward', 'forward', 'right'], cmds: ['forward', 'forward', 'right'],
      en: 'Watch. Each card is one instruction. The rover reads one, does it, then moves on to the next.',
      te: 'Choodu. Prathi card oka instruction. Rover oka card chadivi, aa pani chesi, tarvati card ki veltundi.',
      say: 'చూడు. ప్రతి కార్డ్ ఒక ఇన్‌స్ట్రక్షన్. రోవర్ ఒక కార్డ్ చదివి, ఆ పని చేసి, తర్వాతి కార్డ్ కి వెళ్తుంది.',
    },
    {
      scene: 'map', shot: 'wide', title: { en: 'Predict', te: 'Predict' },
      en: 'Your turn. We add one more forward. Where will the rover stop? Tap that square on the map.',
      te: 'Nee vanthu. Inko forward add chestam. Rover ekkada aagutundi? Map lo aa square nokku.',
      say: 'నీ వంతు. ఇంకో ఫార్వర్డ్ యాడ్ చేస్తాం. రోవర్ ఎక్కడ ఆగుతుంది? మ్యాప్ లో ఆ స్క్వేర్ నొక్కు.',
      try: {
        kind: 'map', setup: ['forward', 'forward', 'right'], cmds: ['forward'], answer: [1, 2],
        right: { en: 'Spot on. It did exactly what the card said.', te: 'Correct. Card lo unnade adi exact ga chesindi.' },
        wrong: { en: 'It stopped one square ahead, facing the way it was turned. Have another go.', te: 'Adi tirigina vaipu, oka square mundu aagindi. Malli try cheyyi.' },
      },
    },
    {
      scene: 'word', shot: 'wide', title: { en: 'Programming', te: 'Programming' }, key: { en: 'PROGRAMMING', te: 'PROGRAMMING' },
      en: 'Writing instructions like these is programming. Next, let me show you where the rover’s instructions are on the screen.',
      te: 'Ilaanti instructions raayadame programming. Tarvata, rover instructions screen meeda ekkada unnayo choopistanu.',
      say: 'ఇలాంటి ఇన్‌స్ట్రక్షన్స్ రాయడమే ప్రోగ్రామింగ్. తర్వాత, రోవర్ ఇన్‌స్ట్రక్షన్స్ స్క్రీన్ మీద ఎక్కడ ఉన్నాయో చూపిస్తాను.',
    },
  ],
  // Mission 2 · step by step
  [
    {
      scene: 'hook', shot: 'close', title: { en: 'The puzzle', te: 'Puzzle' },
      headline: { en: ['Same 3 commands.', 'Different ending?'], te: ['Ade 3 commands.', 'Vere ending aa?'] },
      en: 'Here is a puzzle. Two programs use the very same three commands. Could they end up in different places?',
      te: 'Ikkada oka puzzle. Rendu programs ade moodu commands vaadutayi. Avi vere chotla aagagalava?',
      say: 'ఇక్కడ ఒక పజిల్. రెండు ప్రోగ్రామ్స్ అదే మూడు కమాండ్స్ వాడుతాయి. అవి వేరే చోట్ల ఆగగలవా?',
    },
    {
      scene: 'guess', shot: 'close', title: { en: 'Your guess', te: 'Nee guess' },
      en: 'What do you think? Tap your guess.', te: 'Nee guess enti? Nokku.', say: 'నీ గెస్ ఏంటి? నొక్కు.',
      try: {
        kind: 'guess',
        options: [
          { id: 'same', en: 'No: same commands, same place', te: 'Ledu: ade commands, ade chotu', why: { en: 'That is what most people think. Let us test it.', te: 'Chaala mandi ilaage anukuntaru. Test chesi chuddam.' } },
          { id: 'order', en: 'Yes: the order can change everything', te: 'Avunu: order anni maarchestundi', ok: true, why: { en: 'Good instinct. Let us prove it.', te: 'Manchi guess. Prove chesi chuddam.' } },
          { id: 'luck', en: 'It depends on luck', te: 'Luck meeda depend', why: { en: 'Computers never use luck here. Watch.', te: 'Ikkada computer luck vaadadu. Choodu.' } },
        ],
      },
    },
    {
      scene: 'act', shot: 'follow', title: { en: 'Order one', te: 'Order okati' }, cards: ['forward', 'right', 'forward'], cmds: ['forward', 'right', 'forward'], mark: true,
      en: 'First order: forward, right, forward. The rover drives up, turns, and stops right here.',
      te: 'Modati order: forward, right, forward. Rover paiki velli, tirigi, ikkade aagindi.',
      say: 'మొదటి ఆర్డర్: ఫార్వర్డ్, రైట్, ఫార్వర్డ్. రోవర్ పైకి వెళ్ళి, తిరిగి, ఇక్కడే ఆగింది.',
    },
    {
      scene: 'act', shot: 'follow', title: { en: 'Order two', te: 'Order rendu' }, cards: ['right', 'forward', 'forward'], cmds: ['right', 'forward', 'forward'],
      en: 'Same three commands, new order: right, forward, forward. And it drives straight into a rock.',
      te: 'Ade moodu commands, kotha order: right, forward, forward. Adi straight ga rock ni guddukundi.',
      say: 'అదే మూడు కమాండ్స్, కొత్త ఆర్డర్: రైట్, ఫార్వర్డ్, ఫార్వర్డ్. అది స్ట్రెయిట్ గా రాక్ ని గుద్దుకుంది.',
    },
    {
      scene: 'word', shot: 'wide', title: { en: 'Order', te: 'Order' }, key: { en: 'ORDER', te: 'ORDER' },
      en: 'Same commands, different order, different result. The order is part of the program.',
      te: 'Ade commands, vere order, vere result. Order kuda program lo bhaagame.',
      say: 'అదే కమాండ్స్, వేరే ఆర్డర్, వేరే రిజల్ట్. ఆర్డర్ కూడా ప్రోగ్రామ్ లో భాగమే.',
    },
    {
      scene: 'map', shot: 'wide', title: { en: 'Predict', te: 'Predict' },
      en: 'Your turn. The rover will do right, then forward. Where does it stop? Tap that square.',
      te: 'Nee vanthu. Rover mundu right, tarvata forward chestundi. Adi ekkada aagutundi? Aa square nokku.',
      say: 'నీ వంతు. రోవర్ ముందు రైట్, తర్వాత ఫార్వర్డ్ చేస్తుంది. అది ఎక్కడ ఆగుతుంది? ఆ స్క్వేర్ నొక్కు.',
      try: {
        kind: 'map', setup: [], cmds: ['right', 'forward'], answer: [2, 4],
        right: { en: 'Yes! Turn first, then drive.', te: 'Avunu! Mundu tirigi, tarvata drive.' },
        wrong: { en: 'Not quite: it turns on the spot first, then drives one square. Try again.', te: 'Kaadu: adi unna chote mundu tirigi, tarvata oka square veltundi. Malli try cheyyi.' },
      },
    },
  ],
  // Mission 3 · a language it understands
  [
    {
      scene: 'hook', shot: 'close', bubble: true, title: { en: 'The problem', te: 'Problem' },
      headline: { en: ['“Go to the flag.”', 'So why won’t it move?'], te: ['“Go to the flag.”', 'Mari enduku kadalatledu?'] },
      en: 'We sent the rover a clear message: go to the flag. It did not move an inch. Why not?',
      te: 'Rover ki clear message pampamu: go to the flag. Adi koncham kuda kadalaledu. Enduku?',
      say: 'రోవర్ కి క్లియర్ మెసేజ్ పంపాము: గో టు ద ఫ్లాగ్. అది కొంచెం కూడా కదలలేదు. ఎందుకు?',
    },
    {
      scene: 'guess', shot: 'close', title: { en: 'Your guess', te: 'Nee guess' },
      en: 'What went wrong? Tap your guess.', te: 'Em tappu jarigindi? Nee guess nokku.', say: 'ఏం తప్పు జరిగింది? నీ గెస్ నొక్కు.',
      try: {
        kind: 'guess',
        options: [
          { id: 'broken', en: 'The rover is broken', te: 'Rover paadaipoyindi', why: { en: 'It works fine. Listen to the next part.', te: 'Adi baane pani chestundi. Next part vinu.' } },
          { id: 'english', en: 'It does not understand English', te: 'Rover ki English ardham kaadu', ok: true, why: { en: 'Exactly right.', te: 'Correct.' } },
          { id: 'far', en: 'The flag is too far', te: 'Flag chaala dooram', why: { en: 'Distance is not the problem. The words are.', te: 'Dooram problem kaadu. Words problem.' } },
        ],
      },
    },
    {
      scene: 'word', shot: 'close', title: { en: 'Its language', te: 'Rover language' }, key: { en: 'LANGUAGE', te: 'LANGUAGE' },
      en: 'The rover only understands its own language: a few exact words, like forward, left and right. That is a programming language.',
      te: 'Rover ki tana sontha language matrame ardham avutundi: forward, left, right laanti konni exact words. Ade programming language.',
      say: 'రోవర్ కి తన సొంత లాంగ్వేజ్ మాత్రమే అర్థం అవుతుంది: ఫార్వర్డ్, లెఫ్ట్, రైట్ లాంటి కొన్ని ఎగ్జాక్ట్ వర్డ్స్. అదే ప్రోగ్రామింగ్ లాంగ్వేజ్.',
    },
    {
      scene: 'act', shot: 'follow', title: { en: 'Its words', te: 'Rover words' }, lines: ['forward(2)', 'left()', 'forward(1)'], cmds: ['forward', 'forward', 'left', 'forward'], lineOf: [0, 0, 1, 2],
      en: 'Say it in the rover’s words, and it understands at once. Each line, one step.',
      te: 'Rover words lo cheppu, adi ventane ardham chesukuntundi. Prathi line, oka step.',
      say: 'రోవర్ వర్డ్స్ లో చెప్పు, అది వెంటనే అర్థం చేసుకుంటుంది. ప్రతి లైన్, ఒక స్టెప్.',
    },
    {
      scene: 'word', shot: 'wide', panel: 'exact', title: { en: 'Exact', te: 'Exact' }, key: { en: 'EXACT', te: 'EXACT' },
      en: 'But every letter counts. The words must be exact: a capital letter or a missing bracket, and the rover stops.',
      te: 'Kaani prathi letter mukhyam. Words exact ga undaali: oka capital letter leda bracket miss ayite, rover aagipotundi.',
      say: 'కానీ ప్రతి లెటర్ ముఖ్యం. వర్డ్స్ ఎగ్జాక్ట్ గా ఉండాలి: ఒక క్యాపిటల్ లెటర్ లేదా బ్రాకెట్ మిస్ అయితే, రోవర్ ఆగిపోతుంది.',
    },
    {
      scene: 'pick', shot: 'close', title: { en: 'Spot it', te: 'Kanukko' },
      en: 'Your turn. One of these lines will stop the rover. Tap it.', te: 'Nee vanthu. Ee lines lo okati rover ni aapestundi. Aa line ni nokku.', say: 'నీ వంతు. ఈ లైన్స్ లో ఒకటి రోవర్ ని ఆపేస్తుంది. ఆ లైన్ ని నొక్కు.',
      try: {
        kind: 'pick',
        code: true,
        options: [{ id: 'f2', en: 'forward(2)', te: 'forward(2)' }, { id: 'L', en: 'Left()', te: 'Left()', ok: true }, { id: 'f1', en: 'forward(1)', te: 'forward(1)' }],
        wrong: { en: 'That line is fine: small letters, brackets in place. Look for the odd one.', te: 'Aa line baane undi: small letters, brackets correct. Vere ga unnadi vetuku.' },
        right: { en: 'Yes: Left with a capital L. To the rover, that is a word it has never seen.', te: 'Avunu: capital L tho Left. Rover ki adi eppudu chudani word.' },
      },
    },
  ],
  // Mission 4 · on its own (Earth and Mars in 3D)
  [
    {
      scene: 'space', title: { en: 'The problem', te: 'Problem' },
      headline: { en: ['Mars is 20 minutes away.', 'Can you drive it live?'], te: ['Mars 20 nimishaala dooram.', 'Live ga drive cheyyagalava?'] },
      en: 'A radio message from Earth takes about twenty minutes to reach Mars. So could you steer the rover live, like a video game?',
      te: 'Earth nunchi radio message Mars ki cheradaniki daadapu iravai nimishaalu padutundi. Mari rover ni video game laaga live ga steer cheyyagalava?',
      say: 'ఎర్త్ నుంచి రేడియో మెసేజ్ మార్స్ కి చేరడానికి దాదాపు ఇరవై నిమిషాలు పడుతుంది. మరి రోవర్ ని వీడియో గేమ్ లాగా లైవ్ గా స్టీర్ చెయ్యగలవా?',
    },
    {
      scene: 'guess', title: { en: 'Your guess', te: 'Nee guess' },
      en: 'What do you think? Tap your guess.', te: 'Nee guess enti? Nokku.', say: 'నీ గెస్ ఏంటి? నొక్కు.',
      try: {
        kind: 'guess',
        options: [
          { id: 'joystick', en: 'Yes, with a joystick', te: 'Avunu, joystick tho', why: { en: 'Let us try it and see what happens.', te: 'Try chesi em jarugutundo chuddam.' } },
          { id: 'late', en: 'No, every message arrives late', te: 'Ledu, prathi message late ga cherutundi', ok: true, why: { en: 'Sharp. Watch it happen.', te: 'Correct. Adi jarugutunte choodu.' } },
          { id: 'night', en: 'Only at night', te: 'Raatri matrame', why: { en: 'Time of day does not matter. Distance does.', te: 'Time mukhyam kaadu. Dooram mukhyam.' } },
        ],
      },
    },
    {
      scene: 'joystick', title: { en: 'Try steering', te: 'Steer chesi choodu' },
      en: 'Watch. The rover heads for a rock. You press stop, and your message is still crawling through space when it crashes.',
      te: 'Choodu. Rover rock vaipu veltondi. Nuvvu stop nokkav, kaani nee message inka space lo vellatundagaane adi guddukuntundi.',
      say: 'చూడు. రోవర్ రాక్ వైపు వెళ్తోంది. నువ్వు స్టాప్ నొక్కావ్, కానీ నీ మెసేజ్ ఇంకా స్పేస్ లో వెళ్తుండగానే అది గుద్దుకుంటుంది.',
    },
    {
      scene: 'plan', title: { en: 'On its own', te: 'Tanantata' }, key: { en: 'ON ITS OWN', te: 'TANANTATA' },
      en: 'So we send the whole plan first. Then the rover carries it out on its own, with nobody steering.',
      te: 'Anduke motham plan ni mundu pamputam. Tarvata evaru steer cheyyakunda, rover aa plan prakaaram tanantata taane nadustundi.',
      say: 'అందుకే మొత్తం ప్లాన్ ని ముందు పంపుతాం. తర్వాత ఎవరూ స్టీర్ చెయ్యకుండా, రోవర్ ఆ ప్లాన్ ప్రకారం తనంతట తానే నడుస్తుంది.',
    },
    {
      scene: 'predict', title: { en: 'Predict', te: 'Predict' },
      en: 'Your turn to predict. The rover is about to hit a rock, and you press stop on Earth right now. What happens?',
      te: 'Nee vanthu, predict cheyyi. Rover rock ni guddukobotondi, nuvvu ippude Earth nunchi stop nokkav. Em jarugutundi?',
      say: 'నీ వంతు, ప్రెడిక్ట్ చెయ్యి. రోవర్ రాక్ ని గుద్దుకోబోతోంది, నువ్వు ఇప్పుడే ఎర్త్ నుంచి స్టాప్ నొక్కావ్. ఏం జరుగుతుంది?',
      try: {
        kind: 'pick',
        options: [{ id: 'stops', en: 'It stops just in time', te: 'Correct time ki aagutundi' }, { id: 'crash', en: 'It crashes before the message arrives', te: 'Message cherakamunde guddukuntundi', ok: true }, { id: 'instant', en: 'The message arrives instantly', te: 'Message ventane cherutundi' }],
        wrong: { en: 'Not quite: the message needs about twenty minutes, and the rock is seconds away.', te: 'Kaadu: message ki daadapu iravai nimishaalu kaavali, rock konni seconds dooram lo undi.' },
        right: { en: 'Exactly. When the computer is far away, the program must be right before it runs.', te: 'Correct. Computer dooram lo unnappudu, program run avvakamunde correct ga undaali.' },
      },
    },
    {
      scene: 'alone', title: { en: 'Plan first', te: 'Mundu plan' }, key: { en: 'PLAN FIRST', te: 'MUNDU PLAN' },
      en: 'That is why programmers plan first and check the program in their head. Let me show you how that works here.',
      te: 'Anduke programmers mundu plan chesi, program ni manasulo check chestaru. Ikkada adi ela pani chestundo choopistanu.',
      say: 'అందుకే ప్రోగ్రామర్స్ ముందు ప్లాన్ చేసి, ప్రోగ్రామ్ ని మనసులో చెక్ చేస్తారు. ఇక్కడ అది ఎలా పని చేస్తుందో చూపిస్తాను.',
    },
  ],
];

/** The id of a recorded "idea" clip: mission and beat, counted from 1 (i1-1, i1-2…). */
export const ideaClipId = (mission, beat) => `i${mission + 1}-${beat + 1}`;

/** The id of a recorded clip: mission and step, counted from 1 (m1-1, m1-2…). */
export const clipId = (mission, step) => `m${mission + 1}-${step + 1}`;
