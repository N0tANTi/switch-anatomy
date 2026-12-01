const EASE = {
  lin: (x) => x,
  io: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  i: (x) => x * x * x,
  o: (x) => 1 - Math.pow(1 - x, 3),
  whip: (x) => (x < 0.5 ? 16 * Math.pow(x, 5) : 1 - Math.pow(-2 * x + 2, 5) / 2),
  so: (x) => 1 - Math.pow(1 - x, 2),
  si: (x) => x * x,
  back: (x) => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2),
};

// 16-second 3-Generation Nintendo Switch Evolution Reveal:
// Act 1 (0.0–3.8s): Switch (2017) Neon Blue/Red + WILD LANDS + Joy-Con Click
// Morph 1 (3.8–4.7s): Horizontal Scanline Sweep -> Switch OLED (2021) White + 7.0" TURBO KART
// Act 2 (4.7–7.2s): Switch OLED Hero + Wide Rear Kickstand
// Morph 2 (7.2–8.3s): 360° Magnetic Spin-Morph -> Switch 2 (2025) Obsidian + Cyan/Coral Rails + 7.9" STAR ODYSSEY
// Act 3 (8.3–16.0s): Switch 2 Magnetic Detach + Game Card + 71-Part Full Teardown + Snap Hero
export const BASE_DURATION = 16;

const BASE_KEYS = [
  // Act 1: Tumble in -> Switch (2017) Neon Blue & Red
  { t: 0.0, yaw: 146, pitch: 24, roll: -24, zoom: 1.55, focus: "body", panX: 0, panY: -6, apart: 0, gen: 0, joycon: 0, stand: 0, card: 0, sweep: 0, glitch: 0, glow: [0.78, 0.92, 0.62] },
  { t: 0.55, yaw: 92, pitch: 20, roll: -14, zoom: 1.68, ease: "si" },
  { t: 1.05, yaw: -8, pitch: 15, roll: -4, zoom: 1.88, ease: "lin", panY: 0 },
  { t: 1.42, yaw: -24, pitch: 15, roll: 0, zoom: 2.02, ease: "so", glow: [0.52, 0.5, 0.68] },

  // Whip 1 -> Screen Macro (2017 6.2" LCD WILD LANDS)
  { t: 1.66, yaw: -12, pitch: 8, roll: -2, zoom: 3.1, focus: "screen", panX: 0, panY: 0, ease: "whip" },
  { t: 2.38, yaw: -18, pitch: 10, roll: -3, zoom: 3.35, focus: "screen", panX: 4, panY: 0, ease: "lin" },

  // Pull out slightly + Joy-Con Detach & Iconic Snap Click!
  { t: 2.64, yaw: -22, pitch: 15, roll: 0, zoom: 1.92, focus: "body", panX: 0, panY: 0, joycon: 0, ease: "whip" },
  { t: 3.16, yaw: -26, pitch: 16, roll: 0, zoom: 1.86, focus: "body", joycon: 1, ease: "o" },
  { t: 3.68, yaw: -22, pitch: 15, roll: 0, zoom: 2.02, focus: "body", joycon: 0, ease: "io" },

  // ★ MORPH #1: Switch (2017) -> Switch OLED (2021 Snow White + 7.0" Slim Bezel + TURBO KART)
  { t: 3.82, yaw: -20, pitch: 15, roll: 0, zoom: 2.04, gen: 0, sweep: 0, glitch: 0, ease: "lin" },
  { t: 4.26, yaw: 6, pitch: 14, roll: 3, zoom: 2.22, gen: 0.6, sweep: 0.5, glitch: 1, ease: "io", glow: [0.5, 0.48, 0.82] },
  { t: 4.72, yaw: 24, pitch: 15, roll: 0, zoom: 2.06, gen: 1, sweep: 1, glitch: 0, ease: "so", glow: [0.52, 0.5, 0.7] },

  // Act 2: Switch OLED Hero Breathe -> Whip to Rear Wide OLED Kickstand
  { t: 5.48, yaw: 18, pitch: 15, roll: 0, zoom: 2.15, focus: "body", sweep: 1, glitch: 0, stand: 0, ease: "lin" },
  { t: 5.76, yaw: 154, pitch: 16, roll: -2, zoom: 2.05, focus: "body", stand: 0, ease: "whip" },
  { t: 6.42, yaw: 162, pitch: 18, roll: -2, zoom: 2.12, focus: "body", stand: 52, ease: "io" },
  { t: 7.05, yaw: 168, pitch: 16, roll: 0, zoom: 2.02, focus: "body", stand: 0, ease: "io" },

  // ★ MORPH #2: Switch OLED (2021) -> Switch 2 (2025 Obsidian + Magnetic Cyan/Coral + 7.9" STAR ODYSSEY!)
  { t: 7.22, yaw: 174, pitch: 15, roll: 0, zoom: 2.02, gen: 1, joycon: 0, card: 0, sweep: 1, glitch: 0, ease: "lin" },
  { t: 7.76, yaw: 274, pitch: 17, roll: -6, zoom: 2.24, gen: 1.6, joycon: 0, card: 0, sweep: 1.5, glitch: 1, ease: "io", glow: [0.5, 0.48, 0.85] },
  { t: 8.32, yaw: 336, pitch: 15, roll: 0, zoom: 2.14, gen: 2, joycon: 0, card: 0, sweep: 2, glitch: 0, ease: "so", glow: [0.52, 0.5, 0.72] },

  // Act 3: Switch 2 Magnetic Joy-Con 2 Detach + Red Game Card Eject!
  { t: 8.95, yaw: 332, pitch: 16, roll: 0, zoom: 1.98, focus: "body", joycon: 1, card: 1, sweep: 2, glitch: 0, ease: "o" },
  { t: 9.48, yaw: 334, pitch: 15, roll: 0, zoom: 2.04, focus: "body", joycon: 1, card: 1, ease: "lin" },

  // Whip 4 -> Macro Right Joy-Con 2 (Coral Magnetic Rail + C Button) & 7.9" HDR Screen
  { t: 9.72, yaw: 342, pitch: 10, roll: 3, zoom: 3.35, focus: "joyR", panX: -26, panY: 0, joycon: 1, card: 0, ease: "whip" },
  { t: 10.32, yaw: 336, pitch: 11, roll: 2, zoom: 3.5, focus: "joyR", panX: -20, panY: 0, joycon: 0, ease: "io" },

  // Pull out to Explode Angle
  { t: 10.75, yaw: 314, pitch: 19, roll: 0, zoom: 1.88, focus: "body", panX: 0, panY: 0, joycon: 0, card: 0, apart: 0, ease: "io", glow: [0.52, 0.5, 0.76] },
  { t: 10.85, apart: 0, ease: "lin" },

  // EXPLODE! All 71 parts / 17 assemblies (Display, Heatpipe & Fan, Tegra PCB, 5220mAh, Split Joy-Cons!)
  { t: 11.45, yaw: 308, pitch: 20, roll: -2, zoom: 1.18, focus: "body", panX: 0, panY: -8, apart: 1, ease: "o" },
  { t: 12.65, yaw: 336, pitch: 19, roll: -1, zoom: 1.16, focus: "body", panX: 0, panY: -8, apart: 1, ease: "lin" },
  { t: 13.65, yaw: 318, pitch: 20, roll: -1, zoom: 1.18, focus: "body", panX: 0, panY: -8, apart: 1, ease: "io" },

  // IMPLODE & Magnetic Snap Back Together -> Switch 2 Final Hero!
  { t: 14.62, yaw: 336, pitch: 14, roll: 0, zoom: 2.12, focus: "body", panX: 0, panY: 0, apart: 0, ease: "io", glow: [0.52, 0.46, 0.76] },
  { t: 16.0, yaw: 332, pitch: 13, roll: 0, zoom: 2.24, focus: "body", panX: 0, panY: 0, apart: 0, ease: "o" },
];

const BASE_LABELS = [
  { t: 0.0, hint: "Nintendo Switch (2017) · Neon Blue / Red", readout: "6.2\" LCD · 239 × 14 × 102 mm" },
  { t: 1.55, hint: "6.2\" Display · WILD LANDS", readout: "Tegra X1 · portable & docked" },
  { t: 2.6, hint: "Detachable Joy-Con Rails", readout: "HD Rumble · IR · slide click" },
  { t: 3.9, hint: "2017 → 2021 · Switch OLED Evolution", readout: "7.0\" slim bezel · snow white" },
  { t: 5.65, hint: "Switch OLED · Wide Rear Stand", readout: "full-width adjustable hinge" },
  { t: 7.35, hint: "2021 → 2025 · Switch 2 Evolution", readout: "7.9\" 120Hz HDR · magnetic Joy-Con 2" },
  { t: 9.6, hint: "Switch 2 · Cyan/Coral Rails & C-Button", readout: "dual USB-C · custom Tegra SoC" },
  { t: 10.75, hint: "Full Teardown · Nintendo Switch 2", readout: "{parts} parts · {assemblies} assemblies" },
  { t: 14.45, hint: "Nintendo Switch · 2017 → OLED → Switch 2", readout: "3 generations · {parts} parts" },
];

const REQUESTED = typeof DATA !== "undefined" && DATA.duration ? DATA.duration : BASE_DURATION;
function retimer(keys, duration) {
  const segments = [];
  let fixed = 0;
  for (let i = 1; i < keys.length; i++) {
    const whip = keys[i].ease === "whip";
    segments.push({ a: keys[i - 1].t, b: keys[i].t, whip });
    if (whip) fixed += keys[i].t - keys[i - 1].t;
  }
  const scale = Math.max(0.35, (duration - fixed) / (BASE_DURATION - fixed));
  return (t) => {
    let out = 0;
    for (const s of segments) {
      if (t <= s.a) break;
      const part = Math.min(t, s.b) - s.a;
      out += s.whip ? part : part * scale;
    }
    return out + Math.max(0, t - BASE_DURATION) * scale;
  };
}
const RETIME = retimer(BASE_KEYS, REQUESTED);
export const DURATION = RETIME(BASE_DURATION);
export const KEYS = BASE_KEYS.map((k) => ({ ...k, t: RETIME(k.t) }));
export const LABELS = BASE_LABELS.map((l) => ({ ...l, t: RETIME(l.t) }));
const CHANNELS = ["yaw", "pitch", "roll", "zoom", "panX", "panY", "apart", ...Object.keys(FEATURE_DEFAULTS)];
const DEFAULTS = { yaw: 0, pitch: 0, roll: 0, zoom: 1, panX: 0, panY: 0, apart: 0, ...FEATURE_DEFAULTS };
function track(name) {
  const list = KEYS.filter((k) => k[name] !== void 0).map((k) => ({ t: k.t, v: k[name], ease: k.ease ?? "io" }));
  if (!list.length || list[0].t > 0) list.unshift({ t: 0, v: list.length ? list[0].v : DEFAULTS[name], ease: "lin" });
  return list;
}
const TRACKS = Object.fromEntries(CHANNELS.map((c) => [c, track(c)]));
const FOCUS = KEYS.filter((k) => k.focus !== void 0).map((k) => ({ t: k.t, v: k.focus, ease: k.ease ?? "io" }));
const GLOW = KEYS.filter((k) => k.glow !== void 0).map((k) => ({ t: k.t, v: k.glow, ease: k.ease ?? "io" }));
function sample(list, t, log = false) {
  if (t <= list[0].t) return { a: list[0].v, b: list[0].v, e: 0 };
  for (let i = 1; i < list.length; i++) {
    if (t <= list[i].t) {
      const x = (t - list[i - 1].t) / (list[i].t - list[i - 1].t || 1);
      return { a: list[i - 1].v, b: list[i].v, e: EASE[list[i].ease](x), log };
    }
  }
  const last = list[list.length - 1].v;
  return { a: last, b: last, e: 0 };
}
const mix = (a, b, e) => a + (b - a) * e;
const FRAME = typeof DATA !== "undefined" && DATA.W ? [DATA.W, DATA.H] : [540, 960];
const WIDE_FIT = Math.min(1, FRAME[0] / 540, FRAME[1] / 760);
function fitZoom(z) {
  const x = Math.max(0, Math.min(1, (z - 2.6) / 2));
  return z * Math.pow(WIDE_FIT, 1 - x * x * (3 - 2 * x));
}
export function at(t) {
  const out = {};
  for (const c of CHANNELS) {
    const { a, b, e } = sample(TRACKS[c], t);
    out[c] = c === "zoom" ? Math.exp(mix(Math.log(a), Math.log(b), e)) : mix(a, b, e);
  }
  out.zoom = fitZoom(out.zoom);
  const f = sample(FOCUS, t);
  out.focus = { a: f.a, b: f.b, e: f.e };
  const g = sample(GLOW, t);
  out.glow = g.a.map((v, i) => mix(v, g.b[i], g.e));
  let label = LABELS[0];
  for (const l of LABELS) if (t >= l.t) label = l;
  out.label = label;
  return out;
}
