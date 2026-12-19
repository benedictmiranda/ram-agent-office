// Finding a way on foot, around walls and furniture and through the real doors.
export function paths(solid, [X0, Z0, X1, Z1], cell = 0.16, body = 0.17) {
  const W = Math.ceil((X1 - X0) / cell), H = Math.ceil((Z1 - Z0) / cell), shut = new Uint8Array(W * H), near = new Float32Array(W * H);
  const cx = (i) => X0 + (i + 0.5) * cell, cz = (j) => Z0 + (j + 0.5) * cell, col = (x) => Math.floor((x - X0) / cell), row = (z) => Math.floor((z - Z0) / cell);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) for (const [a, b, c, d] of solid) {
    const dx = Math.max(a - cx(i), 0, cx(i) - c), dz = Math.max(b - cz(j), 0, cz(j) - d), far = Math.hypot(dx, dz);
    if (far < body) shut[j * W + i] = 1; else if (far < 0.42) near[j * W + i] = Math.max(near[j * W + i], (0.42 - far) * 3); // people keep a little off the walls
  }
  const inside = (i, j) => i >= 0 && j >= 0 && i < W && j < H;
  const open = (x, z) => { const i = col(x), j = row(z); return inside(i, j) && !shut[j * W + i]; };
  const clear = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (cell * 0.4)); for (let i = 0; i <= n; i++) if (!open(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)) return false; return true; };
  function nearest(x, z) {
    const i0 = col(x), j0 = row(z); let best = null, least = Infinity;
    for (let r = 0; r < 12 && !best; r++) for (let j = j0 - r; j <= j0 + r; j++) for (let i = i0 - r; i <= i0 + r; i++) if (inside(i, j) && !shut[j * W + i]) { const d = Math.hypot(cx(i) - x, cz(j) - z); if (d < least) { least = d; best = [i, j]; } }
    return best;
  }
  function find(x0, z0, x1, z1) {
    const s = nearest(x0, z0), e = nearest(x1, z1); if (!s || !e) return null;
    const start = s[1] * W + s[0], end = e[1] * W + e[0], done = new Uint8Array(W * H), cost = new Float64Array(W * H).fill(Infinity), from = new Int32Array(W * H).fill(-1), heap = [[0, start]]; cost[start] = 0;
    const guess = (n) => Math.hypot(n % W - e[0], Math.floor(n / W) - e[1]);
    const push = (v) => { heap.push(v); let i = heap.length - 1; while (i) { const u = (i - 1) >> 1; if (heap[u][0] <= heap[i][0]) break; [heap[u], heap[i]] = [heap[i], heap[u]]; i = u; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let m = i; for (const c of [i * 2 + 1, i * 2 + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    while (heap.length) {
      const [, n] = pop(); if (n === end) break; if (done[n]) continue; done[n] = 1;
      const i = n % W, j = Math.floor(n / W);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if ((!di && !dj) || !inside(i + di, j + dj)) continue;
        const m = (j + dj) * W + i + di; if (shut[m] || (di && dj && (shut[j * W + i + di] || shut[(j + dj) * W + i]))) continue;
        const c = cost[n] + Math.hypot(di, dj) * (1 + near[m]); if (c < cost[m]) { cost[m] = c; from[m] = n; push([c + guess(m), m]); }
      }
    }
    if (from[end] < 0 && end !== start) return null;
    const way = []; for (let n = end; n >= 0; n = from[n]) way.push([cx(n % W), cz(Math.floor(n / W))]);
    way.reverse();
    const out = [way[0]]; // straight lines where nothing is in the way
    for (let i = 0; i < way.length - 1;) { let j = Math.min(way.length - 1, i + 40); while (j > i + 1 && !clear(...way[i], ...way[j])) j--; out.push(way[j]); i = j; }
    return out;
  }
  return { find, open, clear };
}
