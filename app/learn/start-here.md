# Learn: start here

The Learn page (`#/learn`): a course drawn as a journey map, and each lesson played as a level.

**How it flows:** `learn-page.js` reads the course from the notes (`../notes/read-the-course.js`),
then shows either the map (no lesson chosen) or one lesson (`#/learn/<lesson>`).

| Folder or file | What it does |
|---|---|
| `learn-page.js` | The page itself: picks the course, shows the map or a lesson |
| `learn-page-words.js` | Every word on the Learn screens, in English and Telugish |
| `learner-progress.js` | Stars and finished levels, remembered in this browser |
| `learn.css` | The look of Learn and of the pieces inside lessons |
| `course-map/` | The journey map. `course-map/course-map.js` is the 3D one (its world is in `course-map/3d-world/`, start with `course-map/3d-world/world.js`); `course-map/flat-map/` is the drawn map for screens without 3D; `course-map/map-layout.js` decides where every stop sits |
| `lesson-player/` | One lesson played chapter by chapter (the idea, try it, remember, explain, exam) |
| `questions-today/` | Today's questions on the Learn home: questions from pages the reader opened come back the next day, then later each time (the schedule is in `../notes/questions-that-come-back.js`) |
| `story-films/` | The short films that act out a lesson's idea on the map. Start with `story-films/play-a-film.js`; the words are in `story-films/film-scripts.js`, the set in `story-films/film-set/` |

The pieces inside a lesson (games, labs, films) are not here: they are in `../lesson-blocks/`.
