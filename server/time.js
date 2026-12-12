// Days are 'YYYY-MM-DD' in the laptop's own time zone.
const two = (n) => String(n).padStart(2, '0');
const parts = (day) => day.split('-').map(Number);

export const dayOf = (date) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
export const addDays = (day, n) => { const [y, m, d] = parts(day); return dayOf(new Date(y, m - 1, d + n)); };
export const weekday = (day) => { const [y, m, d] = parts(day); return new Date(y, m - 1, d).getDay(); };
export const daysBetween = (from, to) => { const n = (day) => { const [y, m, d] = parts(day); return Date.UTC(y, m - 1, d) / 864e5; }; return n(to) - n(from); };

const POSTING = new Set([1, 3, 5]); // Monday, Wednesday, Friday

export function nextPostingDays(today, count, skipToday = false) {
  const days = [];
  for (let day = skipToday ? addDays(today, 1) : today; days.length < count; day = addDays(day, 1)) if (POSTING.has(weekday(day))) days.push(day);
  return days;
}

/** The hour each agent's nightly routine starts. */
export const HOURS = { marketing: 1, prototypes: 2, manager: 6 };

export function lastSlot(agent, now) {
  const slot = new Date(now.getFullYear(), now.getMonth(), now.getDate(), HOURS[agent]);
  if (slot > now) slot.setDate(slot.getDate() - 1);
  return slot;
}

export function nextSlot(agent, now) {
  const slot = lastSlot(agent, now);
  slot.setDate(slot.getDate() + 1);
  return slot;
}
