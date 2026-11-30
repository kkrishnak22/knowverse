// A course's structure, read from the notes: a course is a `category` note, its chapters are its
// `topic` children, and its levels (lessons) are their children with `lesson: true`, in `order`.
// The journey map, the level player and the Learn screen all read it from here.

import { vault } from './store.js';

export const byOrder = (a, b) => a.order - b.order || a.title.localeCompare(b.title, undefined, { numeric: true });

/** Every course: [{ course, modules: [{ module, lessons }], lessons }] (modules are the chapters). */
export function courses() {
  const out = [];
  for (const cat of vault.notes.filter((n) => n.type === 'category')) {
    const modules = (vault.children.get(cat.id) || [])
      .filter((m) => m.type === 'topic')
      .map((m) => ({ module: m, lessons: (vault.children.get(m.id) || []).filter((l) => l.lesson).sort(byOrder) }))
      .filter((m) => m.lessons.length)
      .sort((a, b) => byOrder(a.module, b.module));
    if (modules.length) out.push({ course: cat, modules, lessons: modules.flatMap((m) => m.lessons) });
  }
  return out.sort((a, b) => byOrder(a.course, b.course));
}

/** The course a lesson belongs to, or null. */
export function courseOf(lesson) {
  return courses().find((c) => c.lessons.includes(lesson)) || null;
}

/** The journey map of the course a note belongs to (the course itself or one of its chapters), or null. */
export function mapHrefFor(note) {
  if (!note) return null;
  const course = courses().find((c) => c.course === note || c.modules.some((m) => m.module === note));
  return course ? `#/learn/${course.course.id}` : null;
}

/** Where a note lives on the journey: a lesson's level, a course or chapter's map, else null. */
export function journeyHref(note) {
  if (!note) return null;
  if (note.lesson && !note.placeholder) return `#/learn/${note.id}`;
  return mapHrefFor(note);
}

/** The ids of a course's playable levels, in order (placeholders are not levels yet). */
export const levelIds = (course) => course.lessons.filter((l) => !l.placeholder).map((l) => l.id);
