// A course, read from the notes. A course is a `category` note; its chapters are its `topic`
// children; its levels (lessons) are the chapters' children marked `lesson: true`, put in `order`.
// The journey map, the level player and the Learn page all read courses from here.
//
//   allCourses()           [{ course, modules: [{ module, lessons }], lessons }]  (modules are the chapters)
//   courseOfLesson(lesson) the course a lesson is in
//   levelIdsOf(course)     the ids of the levels that can be played, in order
//   mapAddressFor(note)    '#/learn/<course>' for a course or one of its chapters
//   journeyAddressFor(note) where a note is on the journey: its level, or its course's map

import { library } from './all-notes.js';

/** Sort by `order`, then by title. */
export const inLessonOrder = (a, b) => a.order - b.order || a.title.localeCompare(b.title, undefined, { numeric: true });

const childrenOf = (note) => library.children.get(note.id) || [];

/** Every course in the universe shown, with its chapters and lessons. Courses with no lessons are left out. */
export function allCourses() {
  const courses = [];
  for (const course of library.notes.filter((note) => note.type === 'category')) {
    const modules = childrenOf(course)
      .filter((chapter) => chapter.type === 'topic')
      .map((chapter) => ({ module: chapter, lessons: childrenOf(chapter).filter((note) => note.lesson).sort(inLessonOrder) }))
      .filter((chapter) => chapter.lessons.length)
      .sort((a, b) => inLessonOrder(a.module, b.module));
    if (modules.length) courses.push({ course, modules, lessons: modules.flatMap((chapter) => chapter.lessons) });
  }
  return courses.sort((a, b) => inLessonOrder(a.course, b.course));
}

/** The course a lesson is in, or null. */
export function courseOfLesson(lesson) {
  return allCourses().find((course) => course.lessons.includes(lesson)) || null;
}

/** The address of the journey map for a course or one of its chapters, or null. */
export function mapAddressFor(note) {
  if (!note) return null;
  const course = allCourses().find((found) => found.course === note || found.modules.some((chapter) => chapter.module === note));
  return course ? `#/learn/${course.course.id}` : null;
}

/** Where a note is on the journey: a lesson's level, or the map of its course; null otherwise. */
export function journeyAddressFor(note) {
  if (!note) return null;
  const isAPlayableLesson = note.lesson && !note.placeholder;
  if (isAPlayableLesson) return `#/learn/${note.id}`;
  return mapAddressFor(note);
}

/** The ids of a course's levels that can be played, in order (placeholders are not levels yet). */
export const levelIdsOf = (course) => course.lessons.filter((lesson) => !lesson.placeholder).map((lesson) => lesson.id);
