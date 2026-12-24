// norm.js: maakt van elk pad absolute M/L/C/Q/Z, zodat elke tekenaar (Flutter, canvas, svg) hetzelfde ziet.
const ARG = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };
const f = n => {
  const v = Math.round(n * 100) / 100;
  return Object.is(v, -0) ? 0 : v;
};
export function norm(d) {
  const tk = d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/gi);
  let i = 0,
    x = 0,
    y = 0,
    sx = 0,
    sy = 0,
    cmd = '',
    lx = 0,
    ly = 0,
    vorig = '';
  const uit = [];
  const nem = n => {
    const r = [];
    for (let k = 0; k < n; k++) {
      if (i >= tk.length || /[a-zA-Z]/.test(tk[i])) throw new Error('pad stuk: ' + d);
      r.push(+tk[i++]);
    }
    return r;
  };
  // boogvlaggen kunnen aan elkaar geplakt zijn ("0 01"): dat komt in onze tekeningen niet voor
  while (i < tk.length) {
    if (/[a-zA-Z]/.test(tk[i])) cmd = tk[i++];
    else if (cmd === 'M') cmd = 'L';
    else if (cmd === 'm') cmd = 'l';
    const c = cmd.toLowerCase(),
      rel = cmd === c,
      a = nem(ARG[c]);
    let nu = c;
    if (c === 'z') {
      uit.push('Z');
      x = sx;
      y = sy;
    } else if (c === 'm') {
      x = rel ? x + a[0] : a[0];
      y = rel ? y + a[1] : a[1];
      sx = x;
      sy = y;
      uit.push('M', f(x), f(y));
    } else if (c === 'l') {
      x = rel ? x + a[0] : a[0];
      y = rel ? y + a[1] : a[1];
      uit.push('L', f(x), f(y));
    } else if (c === 'h') {
      x = rel ? x + a[0] : a[0];
      uit.push('L', f(x), f(y));
    } else if (c === 'v') {
      y = rel ? y + a[0] : a[0];
      uit.push('L', f(x), f(y));
    } else if (c === 'c' || c === 's') {
      let q = c === 's' ? [(vorig === 'c' ? 2 * x - lx : x) - (rel ? x : 0), (vorig === 'c' ? 2 * y - ly : y) - (rel ? y : 0), ...a] : a;
      if (rel) q = q.map((v, k) => v + (k % 2 ? y : x));
      uit.push('C', ...q.map(f));
      lx = q[2];
      ly = q[3];
      x = q[4];
      y = q[5];
      nu = 'c';
    } else if (c === 'q' || c === 't') {
      let q = c === 't' ? [(vorig === 'q' ? 2 * x - lx : x) - (rel ? x : 0), (vorig === 'q' ? 2 * y - ly : y) - (rel ? y : 0), ...a] : a;
      if (rel) q = q.map((v, k) => v + (k % 2 ? y : x));
      uit.push('Q', ...q.map(f));
      lx = q[0];
      ly = q[1];
      x = q[2];
      y = q[3];
      nu = 'q';
    } else if (c === 'a') {
      const X = rel ? x + a[5] : a[5],
        Y = rel ? y + a[6] : a[6];
      for (const q of boog(x, y, a[0], a[1], a[2], a[3], a[4], X, Y)) uit.push('C', ...q.map(f));
      x = X;
      y = Y;
    }
    vorig = nu;
  }
  return uit.join(' ');
}
function boog(x1, y1, rx, ry, fi, gr, sw, x2, y2) {
  if (!rx || !ry || (x1 === x2 && y1 === y2)) return [[x1, y1, x2, y2, x2, y2]];
  const D = Math.PI / 180,
    c = Math.cos(fi * D),
    s = Math.sin(fi * D),
    dx = (x1 - x2) / 2,
    dy = (y1 - y2) / 2,
    X = c * dx + s * dy,
    Y = -s * dx + c * dy;
  rx = Math.abs(rx);
  ry = Math.abs(ry);
  const la = (X * X) / rx / rx + (Y * Y) / ry / ry;
  if (la > 1) {
    rx *= Math.sqrt(la);
    ry *= Math.sqrt(la);
  }
  const q = Math.max(0, (rx * rx * ry * ry - rx * rx * Y * Y - ry * ry * X * X) / (rx * rx * Y * Y + ry * ry * X * X)),
    k = (gr === sw ? -1 : 1) * Math.sqrt(q),
    cx = (k * rx * Y) / ry,
    cy = (-k * ry * X) / rx,
    CX = c * cx - s * cy + (x1 + x2) / 2,
    CY = s * cx + c * cy + (y1 + y2) / 2;
  const h = (a, b) => Math.atan2(b, a),
    t1 = h((X - cx) / rx, (Y - cy) / ry);
  let dt = h((-X - cx) / rx, (-Y - cy) / ry) - t1;
  if (sw && dt < 0) dt += 2 * Math.PI;
  if (!sw && dt > 0) dt -= 2 * Math.PI;
  const n = Math.ceil(Math.abs(dt) / (Math.PI / 2) - 1e-6),
    st = dt / n,
    a = (4 / 3) * Math.tan(st / 4),
    P = (t, u = 0, v = 0) => {
      const ex = rx * (Math.cos(t) - u * Math.sin(t)),
        ey = ry * (Math.sin(t) + v * Math.cos(t));
      return [c * ex - s * ey + CX, s * ex + c * ey + CY];
    };
  return Array.from({ length: n }, (_, i) => {
    const A = t1 + i * st,
      B = A + st;
    return [...P(A, a, a), ...P(B, -a, -a), ...(i === n - 1 ? [x2, y2] : P(B))];
  });
}
