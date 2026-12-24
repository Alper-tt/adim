export const category = (t) =>
  t.category ??
  (t.id === 3 ? "sport" : [1, 2].includes(t.id) ? "study" : "other");
export function measure(db, today, month) {
  const completed = {},
    dates = new Map();
  let total = 0,
    study = 0,
    sport = 0,
    planned = 0,
    finished = 0,
    lifetime = 0;
  for (const task of db.items) {
    if (task.note) continue;
    const d = new Date(task.start + "T12:00:00");
    for (
      let k = task.start;
      k <= today && (!task.end || k < task.end);
      d.setDate(d.getDate() + 1), k = d.toLocaleDateString("sv-SE")
    ) {
      if (task.days?.length && !task.days.includes((d.getDay() + 6) % 7))
        continue;
      const state = dates.get(k) || { count: 0, done: 0 };
      dates.set(k, state);
      state.count++;
      const current = k.startsWith(month);
      if (current) planned++;
      if (db.done[k + task.id]) {
        const minutes = Number(task.minutes) || 0;
        state.done++;
        total++;
        const acc = (completed[task.id] ??= { count: 0, minutes: 0 });
        acc.count++;
        acc.minutes += minutes;
        if (category(task) === "study") lifetime += minutes;
        if (current) {
          finished++;
          if (category(task) === "study") study += minutes;
          if (category(task) === "sport") sport += minutes;
        }
      }
      if (!task.days?.length) break;
    }
  }
  let streak = 0,
    best = 0;
  for (const k of [...dates.keys()].sort()) {
    const s = dates.get(k);
    if (s.count === s.done) streak++;
    else if (k !== today) streak = 0;
    best = Math.max(best, streak);
  }
  const xp = total * 10;
  return {
    total,
    study,
    sport,
    planned,
    finished,
    completed,
    streak,
    best,
    xp,
    level: 1 + Math.floor(xp / 100),
    badges: [
      ["İlk adım", total, 1],
      ["7 günlük seri", best, 7],
      ["100 görev", total, 100],
      ["30 saat çalışma", lifetime, 1800],
    ],
  };
}
