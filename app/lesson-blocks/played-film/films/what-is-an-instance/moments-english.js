// What the look-closer moments of "What is an instance" say, in English (film-look-closer.js). A moment
// opens when the learner taps a glowing screen while the film waits; it answers what a curious learner
// asks next. status: draft, drafted by Claude, to be reviewed. Their pictures are in moments-scenes.js.
// Recorded with `npm run film-voice -- what-is-an-instance moments`.

export const ENGLISH_MOMENTS = [
  { id: 'asha', say: "This is like an online shop for the things you need at work. Asha picks the Standard laptop and presses Order Now, the way you'd buy something on Flipkart. But nobody pays here: her manager only has to say yes.", keys: ['Order Now', 'manager'] },
  { id: 'asha-more', say: 'Laptops are not the only thing. People ask for a new phone, a software licence or a desk chair here too.', keys: ['phone'] },
  { id: 'manager', say: "Some requests need a manager's yes first, like Asha's laptop. The manager taps Approve, and the request moves on to the next step. It's like a food order that waits until the restaurant accepts it.", keys: ['Approve'] },
  { id: 'article', say: "Before raising a ticket, this colleague reads a help article. It's like searching on Google for how to reset a password, except her own company wrote the answers.", keys: ['help article'] },
  { id: 'article-more', say: "Many small problems have a quick answer like this, so a ticket is only needed when the article doesn't fix it.", keys: ['ticket'] },
  { id: 'hr', say: 'Not everything is about laptops. People send their questions to HR here too. HR calls each one a case, and it works just like a ticket.', keys: ['case'] },
  { id: 'priya', say: "This is Priya's list of everything she has to do today, in one place, like a to-do list for work.", keys: ['to-do list'] },
  { id: 'changes', say: "Some work is planned ahead, like updating everyone's laptops on one night. It goes on a shared calendar, so nobody is caught by surprise.", keys: ['shared calendar'] },
  { id: 'it', say: "This is the IT team's list. Each row is one ticket, like Priya's. The IT person opens it, reads what she wrote, and starts fixing it.", keys: ['ticket'] },
  { id: 'it-problems', say: "A screen that stays black, a laptop that won't switch on, Wi-Fi that keeps dropping, a password that stopped working. If you can't fix it yourself, it's worth a ticket.", keys: ['ticket'] },
  { id: 'invited', say: "Priya's friends got in because she invited them. Anyone else who tries is kept out, just like a WhatsApp group you were never added to.", keys: ['invited'] },
  { id: 'game-unit', say: "This is where Priya's world really lives: on a computer in the game company's building, switched on day and night, just like the ServiceNow computers we saw earlier.", keys: ['game company', 'day and night'] },
  { id: 'it-team', say: 'The IT team are the people who look after the company\'s laptops, phones and software.', keys: ['IT team'] },
];
