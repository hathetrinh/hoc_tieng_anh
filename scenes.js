function buildCourse(rows) {
  const ordered = [...rows].sort((a, b) => a.slot - b.slot);
  if (ordered.length !== 28 || new Set(rows.map(r => r.id)).size !== rows.length ||
      ordered.some((r, k) => r.slot !== k)) throw new Error('Invalid course IDs');
  const lessons = [];
  for (const row of ordered) {
    if (row.slot % 2 === 0) lessons.push([...topics[row.id.split('.')[0]]]);
    lessons.at(-1).push(row.en, row.vi);
  }
  return { ordered, lessons, cues: ordered.map(row => row.cue) };
}
const { ordered: cardsBySlot, lessons, cues } = buildCourse(course);
