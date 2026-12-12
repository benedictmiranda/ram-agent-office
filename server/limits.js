// Protects the owner's Claude plan: may another job start now?

/** @returns {{open: true} | {open: false, which: 'five'|'week', until: string}} */
export function gate(usage, limits, now) {
  const reached = ['five', 'week']
    .filter((which) => usage[which] && usage[which].pct >= limits[which] && new Date(usage[which].resetsAt) > now)
    .sort((a, b) => new Date(usage[b].resetsAt) - new Date(usage[a].resetsAt));
  return reached.length ? { open: false, which: reached[0], until: usage[reached[0]].resetsAt } : { open: true };
}
