# Telugu style guide

How the course speaks Telugu: in notes (`.te.md`), the Learn screen, and the films' captions and voice.
Decided with the owner on 2026-12-09: **write natural Telugu sentences, and keep the English
technical words** a student will see on the screen at work. Drafted by Claude; the owner reviews.

## 1. Write it in Telugu, don't translate it

Take the idea of the English line and say it the way a Telugu teacher would explain it to a friend.
Never convert an English sentence word by word.

- **Telugu word order.** The verb comes last, and a describing part comes before the thing it
  describes. "An instance is ServiceNow running for one company alone" becomes "Instance ante okka
  company kosame run ayye ServiceNow", not "Instance ante ServiceNow running for one company".
- **No copied English patterns.** "This is what an instance is" copied word for word is "Instance
  ante idi", which no Telugu speaker says. Say "Idhe instance ante" instead.
- **Spoken Telugu, not book Telugu.** Use the words people use at home and at work: "cheyyandi",
  "untundi", "chustaru". Avoid formal, Sanskrit-heavy words (the old "granthika" style) unless
  there is no everyday word.
- **Talk to the student as "meeru"**, warmly, as in the English: "you" becomes "meeru", "your
  world" becomes "mee world".
- **Telugu examples stay the same as the English ones** (Ravi, Priya, Acme, cricket), so a student
  switching languages sees the same story.
- **Whole sentences** (docs/writing-notes-and-lessons.md §2) hold in Telugu too.
- **Name the thing, never "daanni"** (section 1b, first row).

## 1b. Signs a line was translated, and how Telugu says it

Learnt from the owner's corrections (2026-12-10). A line can use only Telugu words and still be
English underneath. Before a Telugish line is written, say it out loud the way you would tell a
colleague at work, then write that down. Then check it against this table.

| Translated (English underneath) | How Telugu says it | Why |
|---|---|---|
| "IT team lo evaro daanni chusukuntaru" | "IT team lo nunchi evaraina aa problem ni chusukuntaru" | "daanni" (it) leaves the student guessing; Telugu says where a person comes from ("lo nunchi") and "evaraina" (anyone) for a job any of them may do |
| "daani sonta copy vastundi, daanni instance antaru" | "oka sonta copy vastundi. Aa copy ni instance antaru" | name the thing again, or split the sentence, instead of "daanni" / "daani" |
| "evaro check cheyyali" (someone must check) | "evaro okaru check cheyyali" | with "-ali" (must), Telugu says "evaro okaru", some one person |
| "web address tho, `zudio.service-now.com` laaga" tacked on at the end | "`zudio.service-now.com` laanti web address" before the thing | the describing part comes before the thing it describes |
| "X, adi Y chestundi" (X, which does Y) | "Y chese X" | English "which / that" clauses become a describing part in front |
| "Google di ni touch cheyadu" | "Google instance ni affect cheyyadu" | English "Google's" ("Google di") is not how a Telugu speaker says it; name the thing |
| one long sentence joined by "kabatti … inka … leka" | two or three short sentences | a long English sentence copied whole is hard to follow when heard |
| "nirminchina", "salahaa", "vidhanam" in a casual line | "punaadi ayina", "cheptundi", "ela" | book Telugu sounds like a translation; use the everyday word |
| "ServiceNow … salahaa istundi" (recommends) | "ServiceNow … try cheyyamani cheptundi" / "follow avvamani cheptundi" | how people actually pass on advice at work |
| "mimmalni meeru adagandi" (ask yourselves) | "okasari aalochinchandi" | "ask yourself" copied word for word |
| "instance, `zudio.service-now.com` laaga, adi employees roju vaade instance" ("which is") | "Production ante employees roju vaade instance." as its own sentence | an English "which is" aside becomes a short sentence of its own |
| "…ServiceNow, aa company sonta data tho, sonta settings tho" (trailing "with") | "…ServiceNow. Andulo company sonta data, settings untayi." | a trailing "with …" becomes "andulo … untayi" |
| "prati script aa upgrade gunda velutundi" (goes through) | "aa upgrade prati script ni touch chestundi" / "upgrade lo nunchi veltundi" | "goes through" copied as "gunda" sounds like a translation |
| "ServiceNow sonta papers cheptayi" | "ServiceNow tana documents lo cheptundi" | name the source the way you would say it |
| "Upgrade mee scripts ki em chestundi." (heading as a statement) | "Upgrade valla mee scripts ki em avutundi?" | an English heading turned into Telugu reads better as the question it answers |
| "Zudio di `…` avvochu" | "Zudio instance address `…` avvochu" | "Zudio di" ("Zudio's") is a copied English possessive |

"Andulo" (in it) is fine where the thing was just named. `tests/telugu-names-the-thing.test.js`
fails on "daanni" / "daani" in any Telugish note, film, game or screen text.

## 2. Which words stay English

**Keep the English word when a student will meet it in English at work**: on a ServiceNow screen,
in a job, in documentation, or from a colleague. That covers ServiceNow's own words (instance,
database, script, rule, upgrade, production), computer words (browser, server, software, web
address), and everyday English words Telugu speakers already use (free, safe, team, phone).

Use Telugu for everything else: ordinary verbs, describing words and the joining words. For
example, "build chestaru" keeps "build", but "kattaaru" (built a house) is plain Telugu in the
game world, where nothing technical is meant.

Never invent or look up a formal Telugu word for a technical term (for example దత్తాంశ నిధి,
dattamsha nidhi, for database): students would not recognise it at work.

An English word keeps its English plural ("scripts", "databases"), and Telugu endings follow it
as a separate word, the way the captions already write them: "instance lo", "company ki".

## 3. Two versions of every line

A Telugish line exists twice, with the same words in the same order:

- **The caption** (`te`), in English letters. This is what students read. Write it the way people
  type Telugu in chats, doubling a long vowel where it helps reading: "maarutundi", "veelainantha".
- **The voice line** (`say`), in Telugu script. The voice can only read Telugu letters (it has no
  reader for Telugu written in English letters). Telugu words get their correct Telugu spelling.
  English words get the one spelling in `tools/telugu/word-list.tsv`.

**Numbers and web addresses** are written as they are said: "dev one two three four five dot
service now dot com". The film shows the written form with `show` (docs/making-played-lessons.md).

## 4. The word list

`tools/telugu/word-list.tsv` holds every English word our Telugish keeps, each with its one Telugu
spelling, so "instance" is spelt the same in every film. Before a new English word goes into a
line, add it to the list. Spell it the way an Indian speaker says the word, not the way it is
written (for example "configuration" is కాన్ఫిగరేషన్, kaanfigareshan).

## 5. Checks

Before anything is recorded, `npm run film-voice -- <film> --te` checks every line, and
`tests/telugu-spelling.test.js` checks every film on `npm run check`:

1. The caption and the voice line have the same number of words.
2. Every English word has exactly the word list's spelling.
3. Every other word, read back from Telugu script into English letters
   (`tools/telugu/read-telugu-in-english-letters.mjs`), sounds like its caption word. A word that
   does not is a Telugu spelling slip or an English word missing from the word list.

4. Every Telugu word is a real one: it is in the Telugu Wikipedia word list, or it is a spoken form
   confirmed in `tools/telugu/spoken-words.tsv` (Wikipedia is written Telugu, so correct spoken forms
   like చెయ్యక్కర్లేదు, cheyyakkarledu, are missing from it). The list is built once per computer, not
   kept in git: `.venv-voice-te/Scripts/python.exe tools/telugu/build-the-telugu-word-list.py`
   (downloads about 215 MB, keeps a 10 MB list, deletes the download). Without it, this step is skipped.

Then, as before (docs/making-played-lessons.md §5), the recogniser scores every take and **the owner
listens**. What the checks cannot catch:

- **A long or short vowel slip** that the caption also leaves unclear ("chala" written as చాల
  instead of చాలా).
- **A correct spelling of the wrong word.** That needs a reader of Telugu script or the owner's
  ears.

**When every take of one sentence scores badly** (all within a few points, say 24–27% wrong), more
takes will not help: the sentence itself is the problem. Learnt 2026-12-10: "ServiceNow ante office
lo pani kosam vaade oka app." on its own scored 24% on all 6 takes; a very short sentence ending on
an English word gives the voice too little to settle into. Joined to the next one with a comma
("…oka app, migatha websites laage adi kuda…"), still natural Telugu, it scored 4%. Look at the
per-sentence best scores after recording, and rewrite a sentence that stays above about 12%.

Learnt 2026-12-17 (Box Lab lesson): a sentence that is mostly English words with Telugu numbers between
them ("length aidu centimetres, breadth moodu centimetres, height rendu centimetres") scored 25%; saying
the unit once at the end ("length aidu, breadth moodu, inka height rendu centimetres untundi") scored
better. A word said three times in a row ("Naalugu, naalugu, naalugu kalipi…") scored 63% on every
take; the voice stumbles on repeats, so say the total instead ("Mottham kalipi pannendu edges untayi").

A native reader of Telugu script checking the word list and a film's voice lines once is the gold
standard; ask the owner whether someone can.
