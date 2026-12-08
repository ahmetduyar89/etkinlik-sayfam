// Küçük SVG satranç tahtası çizici (kitapçık diyagramları için).
const GLYPH = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };
const FILES = "abcdefgh";
const LIGHT = "#f3e3c3", DARK = "#b98a5b";

export function parseFen(fen) {
  const rows = fen.split(" ")[0].split("/");
  if (rows.length !== 8) throw new Error("FEN satır sayısı hatalı: " + fen);
  const pieces = {};
  rows.forEach((row, r) => {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) f += Number(ch);
      else { pieces[FILES[f] + (8 - r)] = ch; f++; }
    }
    if (f !== 8) throw new Error("FEN sütun sayısı hatalı: " + fen);
  });
  return pieces;
}

const xy = (sq) => ({ x: FILES.indexOf(sq[0]) * 40 + 20, y: (8 - Number(sq[1])) * 40 + 20 });

/** Boş tahtada bir taşın gidebileceği kareler (engelsiz). */
export function reach(sq, kind) {
  const f0 = FILES.indexOf(sq[0]), r0 = Number(sq[1]);
  const out = [];
  const add = (f, r) => { if (f >= 0 && f < 8 && r >= 1 && r <= 8) out.push(FILES[f] + r); };
  const slide = (dirs) => dirs.forEach(([df, dr]) => {
    for (let k = 1; k < 8; k++) add(f0 + df * k, r0 + dr * k);
  });
  const orth = [[1,0],[-1,0],[0,1],[0,-1]], diag = [[1,1],[1,-1],[-1,1],[-1,-1]];
  if (kind === "rook") slide(orth);
  if (kind === "bishop") slide(diag);
  if (kind === "queen") slide([...orth, ...diag]);
  if (kind === "king") [...orth, ...diag].forEach(([df, dr]) => add(f0 + df, r0 + dr));
  if (kind === "knight") [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]].forEach(([df, dr]) => add(f0 + df, r0 + dr));
  return out;
}

/**
 * opts: { fen, hl:{kare:renk}, dots:[kare], rings:[kare], arrows:[[a,b,renk]], coords, width }
 */
export function board(opts = {}) {
  const { fen = "8/8/8/8/8/8/8/8", hl = {}, dots = [], rings = [], arrows = [], coords = true, width = 200 } = opts;
  const pieces = parseFen(fen);
  const m = coords ? 18 : 0;
  const S = 320 + m * 2;
  let s = `<svg class="board" viewBox="0 0 ${S} ${S}" width="${width}" xmlns="http://www.w3.org/2000/svg"><g transform="translate(${m},${m})">`;
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const sq = FILES[f] + (8 - r);
    const light = (f + r) % 2 === 0;
    s += `<rect x="${f*40}" y="${r*40}" width="40" height="40" fill="${hl[sq] || (light ? LIGHT : DARK)}"/>`;
  }
  s += `<rect x="0" y="0" width="320" height="320" fill="none" stroke="#5b3a1e" stroke-width="2"/>`;
  if (coords) {
    for (let i = 0; i < 8; i++) {
      s += `<text x="${i*40+20}" y="${320+14}" class="co">${FILES[i]}</text>`;
      s += `<text x="-9" y="${i*40+25}" class="co">${8-i}</text>`;
    }
  }
  for (const sq of dots) { const p = xy(sq); s += `<circle cx="${p.x}" cy="${p.y}" r="7" fill="#2a9d6f" opacity=".85"/>`; }
  for (const sq of rings) { const p = xy(sq); s += `<circle cx="${p.x}" cy="${p.y}" r="17" fill="none" stroke="#d6453d" stroke-width="4"/>`; }
  for (const [sq, ch] of Object.entries(pieces)) {
    const p = xy(sq), white = ch === ch.toUpperCase();
    s += `<text x="${p.x}" y="${p.y+13}" class="pc" fill="${white ? "#fff" : "#1d1d1f"}" stroke="${white ? "#1d1d1f" : "#fff"}" stroke-width="${white ? 1.6 : 0.5}">${GLYPH[ch.toLowerCase()]}</text>`;
  }
  s += `<defs>`;
  const colors = [...new Set(arrows.map((a) => a[2] || "#e8590c"))];
  colors.forEach((c, i) => { s += `<marker id="ah${i}-${c.slice(1)}" markerWidth="5" markerHeight="5" refX="3.2" refY="2.5" orient="auto"><path d="M0,0 L5,2.5 L0,5 z" fill="${c}"/></marker>`; });
  s += `</defs>`;
  for (const [a, b, c = "#e8590c"] of arrows) {
    const p = xy(a), q = xy(b), i = colors.indexOf(c);
    const len = Math.hypot(q.x - p.x, q.y - p.y), ux = (q.x - p.x) / len, uy = (q.y - p.y) / len;
    s += `<line x1="${p.x + ux*10}" y1="${p.y + uy*10}" x2="${q.x - ux*14}" y2="${q.y - uy*14}" stroke="${c}" stroke-width="7" stroke-linecap="round" marker-end="url(#ah${i}-${c.slice(1)})" opacity=".92"/>`;
  }
  s += `</g></svg>`;
  return s;
}

export function glyph(ch) {
  const white = ch === ch.toUpperCase();
  return `<span class="g ${white ? "gw" : "gb"}">${GLYPH[ch.toLowerCase()]}</span>`;
}
