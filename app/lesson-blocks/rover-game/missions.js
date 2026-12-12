// The four missions of the Mars rover game, as words and maps (no rules here: those are in
// game-rules.js). Each mission keeps its Telugish next to the English (`te`); Telugish status:
// draft, to be reviewed by the owner.

/**
 * The four missions. Each one teaches one part of the definition of programming, which the
 * player unlocks by answering the checkpoint question after the mission.
 */
export const MISSIONS = [
  {
    title: 'Give your first instructions',
    part: 'instructions',
    brief: 'The rover on Mars will not move by itself. Add commands to your program, then press Run. Reach the green flag. Pick up the blue rock sample on the way if you can.',
    // What to do, in three plain steps: shown when Explain ends ("Your turn").
    steps: [
      'Look at the green flag on the map. That is where the rover has to go.',
      'Add commands to your program: tap Forward, Left or Right, or drag them in. Each one is one small move.',
      'Press Run and watch. Missed the flag? Change your commands and run again. You cannot break anything.',
    ],
    mode: 'build',
    n: 5, start: [0, 4, 0], goal: [3, 1], sample: [0, 2], rocks: [[2, 3], [4, 4], [1, 3]],
    check: {
      q: 'What made the rover move?',
      options: ['It decided where to go', 'Your instructions', 'It followed the flag'],
      answer: 1,
      why: 'A computer does nothing until it is given instructions.',
      wrong: ['Rovers and computers cannot decide anything by themselves.', '', 'The flag is only a target. The rover cannot see it.'],
    },
    te: {
      title: 'Nee modati instructions ivvu',
      part: 'instructions',
      brief: 'Mars meeda unna rover tanantata kadaladu. Nee program lo commands add chesi, Run nokku. Green flag daaka cheru. Veelaithe daarilo blue rock sample kuda teesko.',
      steps: [
        'Map lo green flag choodu. Rover akkadiki vellali.',
        'Nee program lo commands add cheyyi: Forward, Left leda Right nokku, leda drag chesi pettu. Prathi okkati oka chinna kadalika.',
        'Run nokki choodu. Flag miss ayyinda? Commands maarchi malli run cheyyi. Emi paadavvadu.',
      ],
      check: {
        q: 'Rover ni kadilinchindi edi?',
        options: ['Adi ekkadiki vellaalo adhe decide chesukundi', 'Nuvvu ichina instructions', 'Adi flag ni follow ayyindi'],
        why: 'Instructions ivvakapothe computer emi cheyyadu.',
        wrong: ['Rovers, computers tamantata emi decide cheyyalevu.', '', 'Flag kevalam target matrame. Rover flag ni choodaledu.'],
      },
    },
  },
  {
    title: 'Order matters',
    part: 'step by step',
    brief: 'These are the right commands, but they are mixed up. The rover runs one command at a time, in exactly the order you give. Put them in order. Try to get it right on the first run.',
    // What to do, in three plain steps: shown when Explain ends ("Your turn").
    steps: [
      'The right commands are already here, but in the wrong order.',
      'Tap them one by one to put them into your program in the order you think is right. Picture where the rover is after each one.',
      'Press Run. If it goes wrong, tap a command in your program to take it out, fix the order, and run again.',
    ],
    mode: 'order',
    n: 5, start: [1, 4, 0], goal: [3, 2], sample: [2, 2], rocks: [[1, 1], [3, 4], [0, 2]],
    pool: ['right', 'forward', 'forward', 'forward', 'forward'],
    check: {
      q: 'Why did the order of the commands matter?',
      options: ['The rover runs commands one by one, in order', 'The rover picks a random order', 'The rocks moved'],
      answer: 0,
      why: 'Programs run step by step. The same steps in a different order give a different result.',
      wrong: ['', 'Computers are not random. They follow the exact order you give.', 'The rocks never moved. Only the order of your commands changed.'],
    },
    te: {
      title: 'Order mukhyam',
      part: 'step by step',
      brief: 'Ivi correct commands, kaani kalisipoyayi. Rover okko command ni, nuvvu ichina order lone, okkokkati ga run chestundi. Vaatini correct order lo pettu. First run lone correct ga cheyyadaniki try cheyyi.',
      steps: [
        'Correct commands ikkade unnayi, kaani tappu order lo.',
        'Nuvvu correct anukune order lo vaatini okkokkati ga nokki nee program lo pettu. Prathi card tarvata rover ekkada untundo oohinchu.',
        'Run nokku. Tappu ayite, nee program lo command ni nokki teesesi, order sari chesi, malli run cheyyi.',
      ],
      check: {
        q: 'Commands order enduku mukhyam ayyindi?',
        options: ['Rover commands ni okkokkati ga, order lo run chestundi', 'Rover random order pick chestundi', 'Rocks kadilayi'],
        why: 'Programs step by step run avutayi. Ade steps vere order lo isthe vere result vastundi.',
        wrong: ['', 'Computers random kaadu. Nuvvu ichina exact order ne follow avutayi.', 'Rocks eppudu kadalaledu. Nee commands order matrame maarindi.'],
      },
    },
  },
  {
    title: 'Speak its language',
    part: 'in a language a computer understands',
    brief: 'Press Run to send the message in plain English and see what happens. Then rewrite it using only the words the rover knows: forward(), left() and right(), one per line. forward(3) moves 3 squares.',
    // What to do, in three plain steps: shown when Explain ends ("Your turn").
    steps: [
      'First press Run to send the English message as it is, and see what the rover does.',
      'Then delete it and type the rover\'s own words, one per line, like forward(2) or left().',
      'Press Run again. If it stops with a message, read it: it tells you what is wrong.',
    ],
    mode: 'code',
    n: 5, start: [0, 4, 1], goal: [3, 1], sample: [3, 3], rocks: [[1, 2], [4, 1], [0, 0], [2, 2]],
    starter: 'go to the flag',
    check: {
      q: 'Why was "go to the flag" rejected?',
      options: ['The rover was broken', 'The message was too short', 'Computers only understand exact commands in their own language'],
      answer: 2,
      why: 'We write programs in a programming language, like Python, that the computer understands.',
      wrong: ['It worked once you used its commands.', 'Length was not the problem. The words were.', ''],
    },
    te: {
      title: 'Rover language lo maatlaadu',
      part: 'computer ki ardham ayye language lo',
      brief: 'Mundu plain English lo message pampi Run nokku, em jarugutundo choodu. Tarvata rover ki telisina words tho matrame malli raayi: forward(), left(), right(), line ki okkati. forward(3) ante 3 squares munduku.',
      steps: [
        'Mundu Run nokki English message ni unnadi unnatlu pampu, rover em chestundo choodu.',
        'Tarvata aa English message ni delete chesi rover ki telisina words type cheyyi, line ki okkati, forward(2) leda left() laaga.',
        'Malli Run nokku. Message tho aagipothe, adi chaduvu: em tappo adi cheptundi.',
      ],
      check: {
        q: '"go to the flag" enduku reject ayyindi?',
        options: ['Rover paadaipoyindi', 'Message chaala chinnadi', 'Computers ki tama language lo unna exact commands matrame ardham avutayi'],
        why: 'Manam programs ni Python laanti, computer ki ardham ayye programming language lo raastaam.',
        wrong: ['Rover commands vaadagaane program pani chesindi.', 'Length problem kaadu. Words problem.', ''],
      },
    },
  },
  {
    title: 'No joystick on Mars',
    part: 'solve a problem on its own',
    brief: 'Mars is about 20 light-minutes away. Once you transmit, you cannot steer, pause or stop the rover. The whole program must be right before it runs. Plan the full route around the rocks.',
    // What to do, in three plain steps: shown when Explain ends ("Your turn").
    steps: [
      'Plan the whole route to the flag first, around every rock. Count the squares.',
      'Build the full program before you send it. Run it in your head: where does the rover end up?',
      'Press Transmit to Mars. It first asks you to tap the square where you think the rover will stop. Then it goes, and you cannot steer it. If it goes wrong, fix the program and transmit again.',
    ],
    mode: 'build', delay: true,
    n: 6, start: [0, 5, 0], goal: [5, 0], sample: [4, 1], rocks: [[0, 2], [2, 4], [3, 1], [1, 1], [4, 4], [2, 2], [4, 2]],
    check: {
      q: 'After you pressed Transmit, what was controlling the rover?',
      options: ['You, live, with a joystick', 'The program you wrote', 'Nothing'],
      answer: 1,
      why: 'A program runs on its own. You do the thinking first, and the computer carries it out without you.',
      wrong: ['There is no live control on Mars. The signal takes 20 minutes.', '', 'Something was in control: the instructions you wrote.'],
    },
    te: {
      title: 'Mars meeda joystick ledu',
      part: 'tanantata oka problem solve cheyagaligelaa',
      brief: 'Mars daadapu 20 light-minutes dooram lo undi. Okkasari transmit chesaka, rover ni steer cheyyalevu, pause cheyyalevu, aapalevu. Run avvakamunde motham program correct ga undaali. Rocks chuttu full route plan cheyyi.',
      steps: [
        'Mundu flag daaka motham route plan cheyyi, prathi rock chuttu. Squares lekkapettu.',
        'Pampe mundu full program build cheyyi. Aa program ni manasulo run cheyyi: rover ekkada aagutundi?',
        'Mars ki transmit nokku. Mundu rover ekkada aagutundo anukune square ni nokkamani adugutundi. Tarvata adi veltundi, steer cheyyalevu. Tappu ayite, program fix chesi malli transmit cheyyi.',
      ],
      check: {
        q: 'Transmit nokkina tarvata rover ni control chesindi evaru?',
        options: ['Nuvve, live ga, joystick tho', 'Nuvvu raasina program', 'Evaru kaadu'],
        why: 'Program tanantata run avutundi. Aalochana mundu nuvvu chestav, computer nee sahayam lekunda program ni run chestundi.',
        wrong: ['Mars meeda live control ledu. Signal ki 20 minutes padutundi.', '', 'Edo okati control chesindi: nuvvu raasina instructions.'],
      },
    },
  },
];

/** The sentence the four missions build, one part per mission. */
export const DEFINITION = ['Programming is writing ', 0, ', ', 1, ', ', 2, ', so it can ', 3, '.'];
// Telugu puts the verb last; the parts still come in mission order, so the final round works the same.
export const DEFINITION_TE = ['Programming ante ', 0, ' ni, ', 1, ' ga, ', 2, ', ', 3, ' raayadam.'];

/** The definition sentence in a language. */
export const definition = (lang = 'en') => (lang === 'te' ? DEFINITION_TE : DEFINITION);

/** A mission with its text in the given language (the rules are untouched). */
export function localizeMission(m, lang = 'en') {
  if (lang !== 'te' || !m.te) return m;
  return { ...m, ...m.te, check: { ...m.check, ...m.te.check } };
}
