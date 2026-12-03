// Deterministic personalized birthday card generator.
// Same user + same year always produces the same design; every year the
// (userId, year) seed changes, so theme, palette, decorations and wish rotate.

const THEMES = [
  { key: "royal",    bg1: "#17122e", bg2: "#3d2b12", accent: "#f4c95d", accent2: "#fff3d6", ink: "#fff8e7", deco: "luxury" },
  { key: "floral",   bg1: "#fdeef2", bg2: "#f9d7e8", accent: "#d6336c", accent2: "#8e2a56", ink: "#5b1030", deco: "floral" },
  { key: "pastel",   bg1: "#eef4ff", bg2: "#fbe9ff", accent: "#7c6cf0", accent2: "#ff9ecb", ink: "#3a2f6b", deco: "confetti" },
  { key: "minimal",  bg1: "#ffffff", bg2: "#f2f5f8", accent: "#122943", accent2: "#9fb0c3", ink: "#122943", deco: "minimal" },
  { key: "watercolor", bg1: "#e8f6ff", bg2: "#fdeee4", accent: "#4a90d9", accent2: "#f2a65a", ink: "#274a6d", deco: "splash" },
  { key: "celebration", bg1: "#6d28d9", bg2: "#ec4899", accent: "#fde047", accent2: "#ffffff", ink: "#ffffff", deco: "confetti" },
  { key: "traditional", bg1: "#6e1b1b", bg2: "#b8860b", accent: "#ffe9b0", accent2: "#fff7e0", ink: "#fff3d0", deco: "mandala" },
  { key: "butterfly", bg1: "#eafaf1", bg2: "#d8f3e3", accent: "#2f9e6e", accent2: "#f4a9c8", ink: "#1d5c40", deco: "butterfly" },
  { key: "pearl",    bg1: "#f6f1ff", bg2: "#ece1ff", accent: "#8b5cf6", accent2: "#e9d5ff", ink: "#4c1d95", deco: "pearl" },
  { key: "midnight", bg1: "#0b1e3a", bg2: "#1d4e89", accent: "#7fd4ff", accent2: "#ffd166", ink: "#eaf6ff", deco: "stars" },
];

const WISHES = [
  "Wishing you a year filled with joy, success and unforgettable moments.",
  "May this new year bring you everything your heart has been wishing for.",
  "Another year wiser, brighter and more wonderful than the last.",
  "Here's to a birthday as special as the person you're becoming.",
  "May candles, cake and good company make today absolutely magical.",
  "Sending smiles, warmth and the biggest hug across the miles.",
  "May your dreams take flight and your efforts bloom this year.",
  "You make every room brighter — today we celebrate you!",
  "Growth, gratitude and golden moments — that's your year ahead.",
  "Cheers to you: today, tomorrow and all the amazing days to come.",
  "May your birthday year be your most inspired chapter yet.",
  "Another trip around the sun, and you're still shining brighter.",
  "Wishing you cake, laughter, and everything that makes you happy.",
  "Today the world gets to celebrate someone truly extraordinary.",
];

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const esc = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const W = 1080, H = 1920;

function scatter(rand, theme, n, colors) {
  let out = "";
  for (let i = 0; i < n; i++) {
    const x = rand() * W, y = rand() * H;
    const s = 8 + rand() * 26;
    const rot = rand() * 360;
    const c = colors[Math.floor(rand() * colors.length)];
    const op = (0.25 + rand() * 0.55).toFixed(2);
    if (rand() < 0.5) {
      out += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${s.toFixed(0)}" fill="${c}" opacity="${op}"/>`;
    } else {
      out += `<rect x="${(x - s / 2).toFixed(0)}" y="${(y - s / 4).toFixed(0)}" width="${s.toFixed(0)}" height="${(s / 2).toFixed(0)}" rx="${(s / 8).toFixed(0)}" fill="${c}" opacity="${op}" transform="rotate(${rot.toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`;
    }
  }
  return out;
}

function stars(rand, color, n) {
  let out = "";
  for (let i = 0; i < n; i++) {
    const x = rand() * W, y = rand() * H, r = 6 + rand() * 18;
    out += `<path d="M${x} ${y - r} L${x + r * 0.28} ${y - r * 0.28} L${x + r} ${y} L${x + r * 0.28} ${y + r * 0.28} L${x} ${y + r} L${x - r * 0.28} ${y + r * 0.28} L${x - r} ${y} L${x - r * 0.28} ${y - r * 0.28} Z" fill="${color}" opacity="${(0.5 + rand() * 0.5).toFixed(2)}"/>`;
  }
  return out;
}

function flowers(rand, color, n) {
  let out = "";
  for (let i = 0; i < n; i++) {
    const x = rand() * W, y = rand() * H, r = 10 + rand() * 22;
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      out += `<circle cx="${(x + Math.cos(a) * r * 0.55).toFixed(0)}" cy="${(y + Math.sin(a) * r * 0.55).toFixed(0)}" r="${(r * 0.5).toFixed(0)}" fill="${color}" opacity="0.85"/>`;
    }
    out += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(r * 0.35).toFixed(0)}" fill="#fff" opacity="0.9"/>`;
  }
  return out;
}

function butterflies(rand, color, n) {
  let out = "";
  for (let i = 0; i < n; i++) {
    const x = rand() * W, y = rand() * H, s = 14 + rand() * 26, rot = rand() * 360;
    out += `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${rot.toFixed(0)})" opacity="0.8">
      <ellipse cx="${-s * 0.6}" cy="0" rx="${s}" ry="${s * 0.62}" fill="${color}"/>
      <ellipse cx="${s * 0.6}" cy="0" rx="${s}" ry="${s * 0.62}" fill="${color}"/>
      <ellipse cx="0" cy="${-s * 0.4}" rx="${s * 0.45}" ry="${s * 0.6}" fill="${color}" opacity="0.7"/>
      <ellipse cx="0" cy="${s * 0.4}" rx="${s * 0.45}" ry="${s * 0.6}" fill="${color}" opacity="0.7"/>
      <rect x="-3" y="${-s * 0.8}" width="6" height="${s * 1.6}" rx="3" fill="#3a2a4a"/>
    </g>`;
  }
  return out;
}

function pearls(rand, color, n) {
  let out = "";
  for (let i = 0; i < n; i++) {
    const x = rand() * W, y = rand() * H, r = 8 + rand() * 20;
    out += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(0)}" fill="${color}" opacity="0.9"/>
      <circle cx="${(x - r * 0.3).toFixed(0)}" cy="${(y - r * 0.3).toFixed(0)}" r="${(r * 0.3).toFixed(0)}" fill="#ffffff" opacity="0.8"/>`;
  }
  return out;
}

function mandala(cx, cy, r, color) {
  let out = "";
  for (let i = 1; i <= 4; i++) {
    out += `<circle cx="${cx}" cy="${cy}" r="${(r * i) / 4}" fill="none" stroke="${color}" stroke-width="2" opacity="${0.5 - i * 0.08}"/>`;
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    out += `<circle cx="${(cx + Math.cos(a) * r * 0.75).toFixed(0)}" cy="${(cy + Math.sin(a) * r * 0.75).toFixed(0)}" r="6" fill="${color}" opacity="0.7"/>`;
  }
  return out;
}

function decorations(theme, rand) {
  const colors = [theme.accent, theme.accent2, theme.ink];
  switch (theme.deco) {
    case "luxury": return stars(rand, theme.accent, 40) + scatter(rand, theme, 14, colors);
    case "floral": return flowers(rand, theme.accent, 14) + flowers(rand, theme.accent2, 8) + scatter(rand, theme, 10, colors);
    case "confetti": return scatter(rand, theme, 60, colors);
    case "minimal": {
      let out = "";
      for (let i = 0; i < 8; i++) {
        const y = 200 + i * 200 + rand() * 60;
        out += `<line x1="80" y1="${y.toFixed(0)}" x2="${(160 + rand() * 120).toFixed(0)}" y2="${y.toFixed(0)}" stroke="${theme.accent2}" stroke-width="3" opacity="0.6"/>`;
      }
      return out + scatter(rand, theme, 8, colors);
    }
    case "splash": {
      let out = "";
      for (let i = 0; i < 10; i++) {
        const x = rand() * W, y = rand() * H, rx = 60 + rand() * 160, ry = rx * (0.4 + rand() * 0.4);
        out += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${rx.toFixed(0)}" ry="${ry.toFixed(0)}" fill="${i % 2 ? theme.accent : theme.accent2}" opacity="0.16" transform="rotate(${(rand() * 360).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`;
      }
      return out + scatter(rand, theme, 16, colors);
    }
    case "mandala": return mandala(140, 160, 190, theme.accent) + mandala(W - 140, H - 160, 190, theme.accent) + scatter(rand, theme, 10, colors);
    case "butterfly": return butterflies(rand, theme.accent, 12) + butterflies(rand, theme.accent2, 8) + scatter(rand, theme, 8, colors);
    case "pearl": return pearls(rand, theme.accent, 26) + pearls(rand, theme.accent2, 14);
    case "stars": return stars(rand, theme.accent, 50) + stars(rand, theme.accent2, 25) + scatter(rand, theme, 10, colors);
    default: return scatter(rand, theme, 30, colors);
  }
}

function wrapText(text, maxChars) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > maxChars && cur) { lines.push(cur.trim()); cur = w; }
    else cur += " " + w;
  }
  if (cur.trim()) lines.push(cur.trim());
  return lines.slice(0, 3);
}

export function isBirthdayToday(dateOfBirth) {
  if (!dateOfBirth) return false;
  const d = new Date(dateOfBirth), n = new Date();
  return d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
}

export function ageTurning(dateOfBirth, year = new Date().getFullYear()) {
  if (!dateOfBirth) return null;
  return year - new Date(dateOfBirth).getFullYear();
}

export function birthdayCardSvg(user) {
  const year = new Date().getFullYear();
  const uid = String(user._id || user.id || user.email || "guest");
  const seed = hash(`${uid}:${year}`);
  const rand = mulberry32(seed);
  const theme = THEMES[seed % THEMES.length];
  const wish = WISHES[(seed >>> 8) % WISHES.length];
  const age = user.dateOfBirth ? ageTurning(user.dateOfBirth, year) : null;
  const firstName = esc((user.name || "Friend").split(" ")[0]);
  const fullName = esc(user.name || "Friend");

  const nameLen = fullName.length;
  const nameSize = nameLen > 22 ? 84 : nameLen > 14 ? 104 : 128;
  const wishLines = wrapText(wish, 42);

  let text = `<text x="540" y="640" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="44" letter-spacing="10" fill="${theme.accent}" font-weight="600">HAPPY BIRTHDAY</text>`;
  text += `<text x="540" y="800" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="${nameSize}" fill="${theme.ink}" font-weight="700">${fullName}</text>`;
  if (age) text += `<text x="540" y="890" text-anchor="middle" font-family="Georgia, serif" font-size="40" fill="${theme.accent2 === "#ffffff" ? theme.accent : theme.accent2}" font-style="italic">turning ${age} today</text>`;

  let wy = 1010;
  for (const line of wishLines) {
    text += `<text x="540" y="${wy}" text-anchor="middle" font-family="Georgia, serif" font-size="34" fill="${theme.ink}" opacity="0.85">${esc(line)}</text>`;
    wy += 52;
  }
  text += `<text x="540" y="${H - 120}" text-anchor="middle" font-family="Georgia, serif" font-size="26" letter-spacing="6" fill="${theme.ink}" opacity="0.6">ALUMNI BRIDGE · ${year}</text>`;

  const gid = `bg-${theme.key}-${year}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${theme.bg1}"/><stop offset="100%" stop-color="${theme.bg2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="38%" r="55%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.16"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#${gid})"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  <rect x="36" y="36" width="${W - 72}" height="${H - 72}" fill="none" stroke="${theme.accent}" stroke-width="3" opacity="0.5" rx="36"/>
  <rect x="52" y="52" width="${W - 104}" height="${H - 104}" fill="none" stroke="${theme.accent2}" stroke-width="1.5" opacity="0.35" rx="28"/>
  ${decorations(theme, rand)}
  <g>${text}</g>
</svg>`;
}
