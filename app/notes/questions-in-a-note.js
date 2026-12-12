// A note's questions and answers, for the Q&A tab of the side panel on the Documentation page.
// They are written in the note itself, under a "## Questions" heading, so they live beside the
// text they ask about and get a Telugish version with the rest of the note:
//
//   ## Questions
//
//   One short paragraph: the page in short.
//
//   ### Why do developers avoid scripts? [interview]
//
//   The answer, in Markdown.
//
// The page itself leaves the section out: it is shown only in the side panel.

const QUESTIONS_HEADING = /^##\s+Questions\s*$/;
const ANOTHER_SECTION = /^##\s/;
const A_QUESTION = /^###\s+(.+?)\s*$/;
const INTERVIEW_MARK = /\s*\[interview\]\s*$/i;

/** Split a note's words into what the page shows and its questions. */
export function splitOffTheQuestions(body) {
  const lines = String(body || '').replace(/\r\n/g, '\n').split('\n');
  const start = lines.findIndex((line) => QUESTIONS_HEADING.test(line));
  if (start < 0) return { body: String(body || ''), inShort: '', questions: [] };
  let end = lines.findIndex((line, i) => i > start && ANOTHER_SECTION.test(line) && !A_QUESTION.test(line));
  if (end < 0) end = lines.length;
  const section = lines.slice(start + 1, end);
  const kept = [...lines.slice(0, start), ...lines.slice(end)].join('\n').replace(/\n{3,}/g, '\n\n').trimEnd();
  return { body: kept, ...readTheQuestions(section) };
}

function readTheQuestions(section) {
  const questions = [];
  const inShort = [];
  for (const line of section) {
    const asked = line.match(A_QUESTION);
    if (asked) {
      questions.push({ ask: asked[1].replace(INTERVIEW_MARK, ''), interview: INTERVIEW_MARK.test(asked[1]), answerLines: [] });
    } else if (questions.length) {
      questions[questions.length - 1].answerLines.push(line);
    } else {
      inShort.push(line);
    }
  }
  return {
    inShort: inShort.join('\n').trim(),
    questions: questions
      .map(({ ask, interview, answerLines }) => ({ ask, interview, answer: answerLines.join('\n').trim() }))
      .filter((question) => question.ask && question.answer),
  };
}
