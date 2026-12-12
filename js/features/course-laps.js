// LexiLearn – features/course-laps.js (V13.173)
// A lecke tartalmi lapjainak kulcsai a lecke adatából, az olvasó sorrendjében, az „Ellenőrizd magad” nélkül:
// overview, dialogue, dialogue-notes, szerkezetenként rule:i, examples:i és (ha van) quick:i, phrases, words, culture,
// glance. Ugyanezeket a lapokat rakja ki az olvasó (course-reader.js, buildCourseLaps); a tests/course-laps.test.js
// mind az 57 leckén ellenőrzi, hogy a kettő egyezik.
// A tools/build-course.mjs ebből írja az index laps mezőjét (course_index.js), a lesson-status.js pedig ezzel ellenőrzi
// a visszaolvasott lapkövetést: csak a lecke mostani lapjainak kulcsai érvényesek. Nincs importja (a Node-os építő is
// betölti).

// Van-e gyors kérdés a szerkezethez (pi: a szerkezet sorszáma 0-tól). Ugyanaz a feltétel, mint az olvasó quickFor-jában:
// a lecke saját kérdése a szerkezethez; ha nincs (és nem csak saját kérdéses a lecke), egy példamondat, amelyhez a
// lecke többi példájából legalább három másik jelentés adódik. A kérdés kiválasztása véletlen, a léte nem.
function courseQuickExists(lesson, pi) {
  if ((lesson.quiz || []).some(q => q.point === pi + 1)) return true;
  if (lesson.ownOnly) return false;
  const all = (lesson.points || []).flatMap(p => p.examples || []);
  return (lesson.points[pi]?.examples || []).some(ex => {
    const other = new Set(all.filter(e => e !== ex && e.hu !== ex.hu).map(e => e.hu));
    return other.size >= 3;
  });
}

function courseLapIds(lesson) {
  const ids = ['overview'];
  if (lesson.dialogue?.lines?.length) {
    ids.push('dialogue');
    if (lesson.dialogue.notes?.length) ids.push('dialogue-notes');
  }
  (lesson.points || []).forEach((p, i) => {
    ids.push(`rule:${i}`, `examples:${i}`);
    if (courseQuickExists(lesson, i)) ids.push(`quick:${i}`);
  });
  if (lesson.phrases?.length) ids.push('phrases');
  if (lesson.words?.length) ids.push('words');
  if (lesson.culture?.length) ids.push('culture');
  ids.push('glance');
  return ids;
}

export { courseLapIds, courseQuickExists };
