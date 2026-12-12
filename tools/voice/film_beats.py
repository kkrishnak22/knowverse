"""Where a played film's words and voices are, for the film recorders (record-film-english.py and
record-film-telugu.py). A film lives in app/lesson-blocks/played-film/films/<name>/: its words in
beats-english.js and beats-telugish.js, its voices in voice/en/ and voice/te/.
"""
import json, subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
FILMS = ROOT / "app" / "lesson-blocks" / "played-film" / "films"
TAKES = ROOT / ".voice-takes"   # every Telugu take, kept so a re-run only records what changed

READ_THE_WORDS = ("import { pathToFileURL } from 'node:url';"
                  "const words = await import(pathToFileURL(process.argv[1]).href);"
                  "console.log(JSON.stringify(words[process.argv[2]]));")


def film_folder(name):
    folder = FILMS / name
    if not folder.is_dir():
        known = ", ".join(sorted(p.name for p in FILMS.iterdir() if p.is_dir()))
        raise SystemExit(f"There is no film called {name!r}. Films: {known}")
    return folder


def film_beats(name, language):
    """The film's beats in "en" or "te", read from its words file by Node (they are written in JavaScript)."""
    file, table = ("beats-english.js", "ENGLISH_BEATS") if language == "en" else ("beats-telugish.js", "TELUGISH_BEATS")
    found = subprocess.run(["node", "--input-type=module", "-e", READ_THE_WORDS, str(film_folder(name) / file), table],
                           capture_output=True, text=True, encoding="utf-8", check=True)
    return json.loads(found.stdout)


def film_lines(name, language, asked):
    """What to record, as (file name without its ending, line) pairs: the film's beats by number ("3 7",
    or all of them), or its look-closer moments ("moments", or "moments asha"), whose words are in
    moments-english.js and moments-telugish.js and whose files are moment-<id>.mp3."""
    if asked and asked[0] == "moments":
        file, table = ("moments-english.js", "ENGLISH_MOMENTS") if language == "en" else ("moments-telugish.js", "TELUGISH_MOMENTS")
        found = subprocess.run(["node", "--input-type=module", "-e", READ_THE_WORDS, str(film_folder(name) / file), table],
                               capture_output=True, text=True, encoding="utf-8", check=True)
        wanted = set(asked[1:])
        return [(f"moment-{line['id']}", line) for line in json.loads(found.stdout) if not wanted or line["id"] in wanted]
    numbers = {int(a) for a in asked if a.isdigit()}
    return [(f"beat-{n}", beat) for n, beat in enumerate(film_beats(name, language), 1) if not numbers or n in numbers]


def voice_folder(name, language):
    folder = film_folder(name) / "voice" / language
    folder.mkdir(parents=True, exist_ok=True)
    return folder
