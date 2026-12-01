import * as G from "../kit/lathe.mjs";

const TAU = Math.PI * 2;
const unit = G.unit3;
const add = G.add3;
const mul = G.mul3;
const sub = G.sub3;
const dot = G.dot3;
const cross = G.cross3;

export const frame = (o, a, u) => {
  const A = unit(a);
  const U = unit(sub(u, mul(A, dot(u, A))));
  return { o, a: A, u: U, v: cross(A, U) };
};

const AX = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
const NX = [-1, 0, 0];
const NY = [0, -1, 0];
const NZ = [0, 0, -1];
const vx = (X) => -X;

export const BODY = { TW: 86, JW: 34, GAP: 1, H: 104, front: 8, back: -8 };

const FONT = "Helvetica, Arial, sans-serif";
const MONO = "'Courier New', Courier, monospace";

const ring = (r, steps = 56) =>
  Array.from({ length: steps }, (_, j) => {
    const a = (TAU * j) / steps;
    return `${j ? "L" : "M"}${(r * Math.cos(a)).toFixed(3)} ${(r * Math.sin(a)).toFixed(3)}`;
  }).join("") + "Z";

const rrect = (x0, y0, x1, y1, r) =>
  `M${x0 + r} ${y0}H${x1 - r}A${r} ${r} 0 0 1 ${x1} ${y0 + r}V${y1 - r}A${r} ${r} 0 0 1 ${x1 - r} ${y1}H${x0 + r}A${r} ${r} 0 0 1 ${x0} ${y1 - r}V${y0 + r}A${r} ${r} 0 0 1 ${x0 + r} ${y0}Z`;

const text = (x, y, s, size, { tone = "hi", anchor = "middle", weight = 400, family = FONT, style = "" } = {}) =>
  `<text class="iso-face-text" data-tone="${tone}" font-size="${size}" text-anchor="${anchor}"${weight !== 400 ? ` font-weight="${weight}"` : ""} style="font-family:${family.replace(/"/g, "'")};letter-spacing:.06em;${style}" transform="translate(${x.toFixed(3)} ${y.toFixed(3)})">${s}</text>`;

const line = (d, tone = "lo") => `<path class="iso-line" data-tone="${tone}" d="${d}"/>`;

function roundedRectRadii(u0, v0, u1, v1, radii = [0, 0, 0, 0], steps = 7) {
  const out = [];
  const corner = (cu, cv, r, a0) => {
    for (let j = 0; j <= steps; j++) {
      const a = a0 + (j / steps) * (Math.PI / 2);
      out.push([cu + r * Math.cos(a), cv + r * Math.sin(a)]);
    }
  };
  const [r0, r1, r2, r3] = radii;
  if (r0 > 0) corner(u0 + r0, v0 + r0, r0, Math.PI);
  else out.push([u0, v0]);
  if (r1 > 0) corner(u1 - r1, v0 + r1, r1, 1.5 * Math.PI);
  else out.push([u1, v0]);
  if (r2 > 0) corner(u1 - r2, v1 - r2, r2, 0);
  else out.push([u1, v1]);
  if (r3 > 0) corner(u0 + r3, v1 - r3, r3, 0.5 * Math.PI);
  else out.push([u0, v1]);
  return out;
}

function roundedRect(u0, v0, u1, v1, r, round = [1, 1, 1, 1], steps = 6) {
  return roundedRectRadii(u0, v0, u1, v1, round.map((f) => (f ? r : 0)), steps);
}

export function buildObject(T, { layer }) {
  const parts = {};
  const groups = {};
  const explode = [];
  const anchors = {};
  const features = [];
  const L = layer;

  const root = T.group("root", { free: { origin: [0, 0, 52] } });
  groups.root = root;

  const assembly = (name, dir, travel, delay = 0, parent = root) => {
    const g = T.group(name, { parent, slide: { direction: unit(dir), travel } });
    groups[name] = g;
    explode.push({ name, travel, delay });
    return g;
  };

  const hinge = (name, parent, point, axis, range) => {
    const g = T.group(name, { parent, hinge: { point, axis, range } });
    groups[name] = g;
    return g;
  };

  const part = (p) => (parts[p.name] = p);

  const prismOn =
    (axis, u) =>
    (name, group, poly, s0, s1, o = {}) =>
      part(
        T.prism({
          name,
          group,
          layer: L,
          F: frame([0, 0, 0], axis, u),
          polygon: poly,
          s0,
          s1,
          steps: 5,
          tone: o.tone ?? "hi",
          crease: o.crease ?? "lo",
          bevel: o.bevel ?? 0,
          material: o.material,
          lit: o.lit,
          details: o.details,
        }),
      );

  const prismY = prismOn(AX.y, AX.z);
  const prismZ = prismOn(AX.z, AX.x);

  const round = (name, group, F, s0, s1, r, o = {}) =>
    part(
      T.round({
        name,
        group,
        layer: L,
        F,
        s0,
        s1,
        r,
        ends: o.ends,
        tone: o.tone ?? "hi",
        crease: o.crease ?? "lo",
        material: o.material,
        lit: o.lit,
        details: o.details,
      }),
    );

  const plane = (p, o, u, v, svg, normal, fade = [0.04, 0.3]) => T.plane({ part: p, o, u, v, svg, normal, fade });

  const panelY = (name, group, [X0, X1], [y0, y1], [z0, z1], o = {}) => {
    const radii = o.radii ?? (o.r ? (o.round ?? [1, 1, 1, 1]).map((f) => (f ? o.r : 0)) : [0, 0, 0, 0]);
    const poly = roundedRectRadii(z0, vx(X1), z1, vx(X0), radii, o.steps ?? 7);
    return prismY(name, group, poly, y0, y1, o);
  };

  const box = (name, group, [X0, X1], [y0, y1], [z0, z1], o = {}) =>
    prismZ(
      name,
      group,
      o.r ? roundedRect(vx(X1), y0, vx(X0), y1, o.r, o.round, 6) : [[vx(X1), y0], [vx(X0), y0], [vx(X0), y1], [vx(X1), y1]],
      z0,
      z1,
      o,
    );

  const FRONT = { u: [-1, 0, 0], v: [0, 0, -1] };
  const TOP = { u: [-1, 0, 0], v: [0, 1, 0] };
  const RIGHT = { u: [0, -1, 0], v: [0, 0, -1] };
  const LEFT = { u: [0, 1, 0], v: [0, 0, -1] };
  const BACK = { u: [1, 0, 0], v: [0, 0, -1] };

  const { TW, JW, GAP, H, front, back } = BODY;

  // =========================================================================
  // 1. FRONT DISPLAY GLASS — 3 GENERATIONS (2017 6.2" -> 2021 7.0" OLED -> 2025 7.9" SWITCH 2)
  // =========================================================================

  const glassG = assembly("screen.glass", AX.y, 148, 0.0);
  {
    const g = panelY("screen.glass", glassG, [-TW + 3, TW - 3], [front - 0.6, front + 0.3], [3, H - 3], {
      material: "rubber",
      tone: "hi",
      r: 3.5,
      bevel: 0.2,
    });

    // Gen 0 (Switch 2017): Thick bezel + 6.2" LCD — Open-world mountain adventure (WILD LANDS)
    const gen0 =
      `<g class="sw-gen-0">` +
      `<rect x="-82" y="-48" width="164" height="96" rx="2.8" style="fill:#181a1d"/>` +
      // Thick bezel speakers/sensor hints
      `<rect x="-56" y="42.5" width="12" height="1.8" rx="0.9" style="fill:#2c2f34"/>` +
      `<rect x="44" y="42.5" width="12" height="1.8" rx="0.9" style="fill:#2c2f34"/>` +
      // 6.2" screen window (126 x 71 mm)
      `<rect x="-63" y="-36" width="126" height="71" rx="1.2" style="fill:#74b9d8;stroke:#383d44;stroke-width:.6"/>` +
      // Sky gradient bands + golden sun
      `<rect x="-63" y="-36" width="126" height="24" style="fill:#529cc4"/>` +
      `<circle cx="32" cy="-21" r="7.5" style="fill:#ffe484"/>` +
      // Distant blue-violet peaks + mid emerald ridge + foreground cliff
      `<path d="M-63 14L-32 -14L-6 8L20 -18L52 10L63 -2V35H-63Z" style="fill:#457c85"/>` +
      `<path d="M-63 22L-24 2L14 18L44 4L63 16V35H-63Z" style="fill:#5ca364"/>` +
      `<path d="M-63 12L-30 10L-16 26L-22 35H-63Z" style="fill:#376145"/>` +
      // Hero silhouette on cliff + green stamina wheel
      `<rect x="-38" y="3" width="3.5" height="7.5" rx="1" style="fill:#1e2922"/>` +
      `<circle cx="-36.2" cy="1.2" r="2.0" style="fill:#1e2922"/>` +
      `<circle cx="-26" cy="1" r="4.2" style="fill:none;stroke:#24332a;stroke-width:2.0"/>` +
      `<circle cx="-26" cy="1" r="4.2" style="fill:none;stroke:#6cf266;stroke-width:1.4;stroke-dasharray:20 8"/>` +
      // Red heart containers top-left
      `<circle cx="-55" cy="-29" r="2.4" style="fill:#f24949"/><circle cx="-48" cy="-29" r="2.4" style="fill:#f24949"/><circle cx="-41" cy="-29" r="2.4" style="fill:#f24949"/><circle cx="-34" cy="-29" r="2.4" style="fill:#f24949"/>` +
      `<text font-size="3.4" font-weight="700" style="fill:#fff;font-family:${MONO}" x="24" y="-27.5">WILD LANDS</text>` +
      `<text font-size="2.6" style="fill:#8b9099;font-family:${MONO}" text-anchor="middle" x="0" y="44">6.2" LCD · 2017</text>` +
      `</g>`;

    // Gen 1 (Switch OLED 2021): Ultra-slim bezel + 7.0" Vivid OLED — Rainbow Kart Racing (TURBO KART)
    const gen1 =
      `<g class="sw-gen-1" style="opacity:0">` +
      `<rect x="-82" y="-48" width="164" height="96" rx="2.8" style="fill:#101215"/>` +
      // 7.0" OLED window (144 x 82 mm — dramatically thinner bezel!)
      `<rect x="-72" y="-41" width="144" height="82" rx="1.2" style="fill:#1a153a;stroke:#333944;stroke-width:.5"/>` +
      // Starry vivid OLED night sky + neon city skyline
      `<rect x="-72" y="-41" width="144" height="32" style="fill:#261a57"/>` +
      `<circle cx="-48" cy="-30" r="1.2" style="fill:#fff"/><circle cx="-18" cy="-34" r="1.5" style="fill:#ffd55a"/><circle cx="38" cy="-28" r="1.2" style="fill:#5ef2e6"/><circle cx="56" cy="-33" r="1.4" style="fill:#ff6ca8"/>` +
      // Rainbow road perspective lanes!
      `<path d="M-12 -9H12L62 41H-62Z" style="fill:#ff4b6e"/>` +
      `<path d="M-9 -9H9L46 41H-46Z" style="fill:#ffbe3b"/>` +
      `<path d="M-6 -9H6L30 41H-30Z" style="fill:#3de88c"/>` +
      `<path d="M-3 -9H3L15 41H-15Z" style="fill:#2cc8ff"/>` +
      `<path d="M0 -9V41" style="stroke:#fff;stroke-width:.9;stroke-dasharray:4 4"/>` +
      // Boost chevron pad
      `<path d="M-14 10L0 2L14 10" style="fill:none;stroke:#fff;stroke-width:2.0"/>` +
      // Player racing kart + rival kart
      `<rect x="-12" y="18" width="24" height="12" rx="3" style="fill:#e82c3c;stroke:#fff;stroke-width:.8"/>` +
      `<rect x="-15" y="20" width="4" height="8" rx="1.2" style="fill:#181a1d"/>` +
      `<rect x="11" y="20" width="4" height="8" rx="1.2" style="fill:#181a1d"/>` +
      `<circle cx="0" cy="21" r="4.2" style="fill:#ffe0c2;stroke:#e82c3c;stroke-width:1.2"/>` +
      `<rect x="16" y="0" width="13" height="7" rx="2" style="fill:#2ac6f0;stroke:#fff;stroke-width:.6"/>` +
      // Vivid OLED HUD
      `<text font-size="8.5" font-weight="900" font-style="italic" style="fill:#ffd54a;font-family:${FONT}" x="-66" y="-26">1st</text>` +
      `<text font-size="3.4" font-weight="700" style="fill:#fff;font-family:${MONO}" x="30" y="-31">LAP 3/3</text>` +
      `<text font-size="2.8" font-weight="700" style="fill:#7df9ff;font-family:${MONO}" x="30" y="-25">TURBO KART</text>` +
      `<text font-size="2.4" style="fill:#9ea4b0;font-family:${MONO}" text-anchor="middle" x="0" y="45.6">7.0" OLED · 2021</text>` +
      `</g>`;

    // Gen 2 (Switch 2 2025): Edge-to-edge 7.9" 120Hz HDR Display — Next-Gen GALAXY WORLD
    const gen2 =
      `<g class="sw-gen-2" style="opacity:0">` +
      `<rect x="-82" y="-48" width="164" height="96" rx="2.8" style="fill:#0b0d11"/>` +
      // Massive 7.9" near-bezel-less display (156 x 89 mm!)
      `<rect x="-78" y="-44.5" width="156" height="89" rx="1.6" style="fill:#0f172a;stroke:#233044;stroke-width:.5"/>` +
      // Deep space horizon + glowing planetary ring + cyan/coral neon cyber grid
      `<circle cx="0" cy="2" r="24" style="fill:#1c3d5e;stroke:#2ad8fa;stroke-width:1.2"/>` +
      `<ellipse cx="0" cy="4" rx="46" ry="11" style="fill:none;stroke:#ff645c;stroke-width:1.6"/>` +
      `<ellipse cx="0" cy="4" rx="38" ry="8.5" style="fill:none;stroke:#2ad8fa;stroke-width:.8"/>` +
      // Perspective synthwave horizon grid at bottom
      `<path d="M-78 24H78M-78 31H78M-78 39H78M-20 18L-66 44.5M0 18V44.5M20 18L66 44.5M-42 18L-78 34M42 18L78 34" style="stroke:#2ad8fa;stroke-width:.55;opacity:.65"/>` +
      // Next-gen sleek starship silhouette
      `<path d="M0 14L14 34L0 29L-14 34Z" style="fill:#f4f7fb;stroke:#0b0d11;stroke-width:.7"/>` +
      `<path d="M-5 31L-2 38L0 32L2 38L5 31" style="fill:#ff5a52"/>` +
      // Crisp Switch 2 Cyan + Coral HUD badges
      `<rect x="-73" y="-39.5" width="38" height="7.5" rx="1.5" style="fill:#00c8f0"/>` +
      `<text font-size="4.0" font-weight="800" style="fill:#08161f;font-family:${FONT};letter-spacing:.06em" x="-69.5" y="-34.2">SWITCH 2</text>` +
      `<rect x="36" y="-39.5" width="37" height="7.5" rx="1.5" style="fill:#ff5a52"/>` +
      `<text font-size="3.6" font-weight="800" style="fill:#fff;font-family:${MONO}" x="39" y="-34.4">120Hz HDR</text>` +
      `<text font-size="4.4" font-weight="800" text-anchor="middle" style="fill:#f2f7ff;font-family:${FONT};letter-spacing:.14em" x="0" y="-27">STAR ODYSSEY</text>` +
      `</g>`;

    // Transition scanline glitch bars across the display
    const glitch =
      `<g class="sw-glitch" style="opacity:0">` +
      `<rect x="-78" y="-34" width="156" height="9" style="fill:#00c8f0;opacity:.85"/>` +
      `<rect x="-78" y="-12" width="156" height="6" style="fill:#ffffff;opacity:.9"/>` +
      `<rect x="-78" y="8" width="156" height="10" style="fill:#ff5a52;opacity:.85"/>` +
      `<rect x="-78" y="28" width="156" height="5" style="fill:#00c8f0;opacity:.75"/>` +
      `</g>`;

    plane(g, [0, front + 0.32, 52], FRONT.u, FRONT.v, gen0 + gen1 + gen2 + glitch, AX.y, [0.02, 0.2]);
  }
  anchors.screen = [0, front + 0.3, 52];

  // =========================================================================
  // 2. FRONT TABLET FRAME & TOP CONTROLS  (y: 3.6..7.4)
  // =========================================================================

  const frontG = assembly("shell.front", AX.y, 110, 0.05);
  {
    panelY("front.face", frontG, [-TW, TW], [5.8, front - 0.6], [0, H], { material: "slate", tone: "hi", r: 4, crease: "faint" });
    // Top & bottom rim walls
    const rimT = box("front.rim.T", frontG, [-TW + 4, TW - 4], [3.6, 5.8], [H - 3, H], { material: "slate", tone: "hi", crease: "faint" });
    {
      // Top exhaust vents + Switch 2 top USB-C mark
      let vents = "";
      for (let i = 0; i < 6; i++) vents += `<rect x="${12 + i * 5.2}" y="-0.9" width="3.0" height="1.8" rx="0.5" style="fill:#121417"/>`;
      plane(rimT, [0, 4.7, H + 0.02], TOP.u, TOP.v, vents, AX.z);
    }
    box("front.rim.B", frontG, [-TW + 4, TW - 4], [3.6, 5.8], [0, 3], { material: "slate", tone: "hi", crease: "faint" });
    // Power & Volume buttons on top-left
    box("btn.power", frontG, [-70, -64], [4.0, 5.6], [H, H + 1.2], { material: "rubber", tone: "hi", r: 0.4 });
    box("btn.vol", frontG, [-58, -44], [4.0, 5.6], [H, H + 1.2], { material: "rubber", tone: "hi", r: 0.4 });
  }

  // =========================================================================
  // 3. LCD / OLED DISPLAY PANEL & METAL MID-FRAME  (y: 4.0..5.4)
  // =========================================================================

  const lcdG = assembly("lcd.panel", AX.y, 76, 0.11);
  {
    const lm = panelY("lcd.matrix", lcdG, [-78, 78], [4.6, 5.4], [8, 96], { material: "gunmetal", tone: "hi", r: 2 });
    {
      let grid = "";
      for (let x = -70; x <= 70; x += 14) grid += `M${x} -40V40`;
      for (let y = -36; y <= 36; y += 12) grid += `M-72 ${y}H72`;
      plane(lm, [0, 5.42, 52], FRONT.u, FRONT.v, line(grid, "lo") + text(0, 2, "DISPLAY MATRIX MODULE", 4.2, { tone: "mid", family: MONO }), AX.y);
    }
    panelY("lcd.frame", lcdG, [-80, 80], [4.0, 4.6], [6, 98], { material: "steel", tone: "hi", r: 2 });
  }

  // =========================================================================
  // 4. THERMAL ASSEMBLY — COPPER HEATPIPE + CENTRIFUGAL BLOWER FAN  (y: 1.9..3.5)
  // =========================================================================

  const thermalG = assembly("thermal", AX.y, 42, 0.17);
  {
    // Aluminum EMI & thermal shield over CPU/battery zone
    const sh = panelY("thermal.shield", thermalG, [-74, 4], [1.9, 2.5], [16, 88], { material: "steel", tone: "hi", r: 2 });
    plane(sh, [vx(-35), 2.52, 52], FRONT.u, FRONT.v, text(0, -18, "EMI THERMAL SHIELD", 3.6, { tone: "mid", family: MONO }) + `<rect x="-18" y="-12" width="36" height="30" rx="2" style="fill:none;stroke:#7d8389;stroke-width:.6"/>`, AX.y);

    // Iconic Centrifugal Cooling Fan (right side!)
    const fanF = frame([vx(30), 1.9, 58], AX.y, AX.z);
    const fan = round("fan.housing", thermalG, fanF, 0, 1.5, 20, { material: "gunmetal", tone: "hi", details: { seams: [0.8] } });
    {
      let blades = "";
      for (let i = 0; i < 15; i++) {
        const a = (TAU * i) / 15;
        const x0 = 6.5 * Math.cos(a);
        const y0 = 6.5 * Math.sin(a);
        const x1 = 17.5 * Math.cos(a + 0.35);
        const y1 = 17.5 * Math.sin(a + 0.35);
        blades += `M${x0.toFixed(2)} ${y0.toFixed(2)}Q${(12 * Math.cos(a + 0.08)).toFixed(2)} ${(12 * Math.sin(a + 0.08)).toFixed(2)} ${x1.toFixed(2)} ${y1.toFixed(2)}`;
      }
      plane(
        fan,
        [vx(30), 3.42, 58],
        FRONT.u,
        FRONT.v,
        `<circle r="18.2" style="fill:#1c1f24;stroke:#5d646d;stroke-width:.5"/>` +
          `<path d="${blades}" style="fill:none;stroke:#98a0aa;stroke-width:1.15"/>` +
          `<circle r="6.8" style="fill:#b3633e;stroke:#3a1a0c;stroke-width:.5"/>` +
          `<circle r="2.6" style="fill:#363a40"/>`,
        AX.y,
      );
    }

    // Copper Heat Pipe (3 flush convex segments from Tegra CPU -> Exhaust Fins!)
    panelY("heatpipe.cold", thermalG, [-22, -2], [2.5, 3.4], [48, 62], { material: "copper", tone: "hi", r: 2 });
    panelY("heatpipe.arm", thermalG, [-2, 34], [2.5, 3.4], [81, 88], { material: "copper", tone: "hi", r: 1.5 });
    panelY("heatpipe.rise", thermalG, [-14, -7], [2.5, 3.4], [62, 88], { material: "copper", tone: "hi", r: 1.5 });

    // Top Copper Heatsink Fin Array
    const fins = panelY("heatsink.fins", thermalG, [10, 48], [1.9, 3.4], [89, 97], { material: "copper", tone: "hi", r: 1 });
    {
      let fd = "";
      for (let x = -17; x <= 17; x += 2.2) fd += `M${x.toFixed(1)} -3.5V3.5`;
      plane(fins, [vx(29), 3.42, 93], FRONT.u, FRONT.v, line(fd, "lo"), AX.y);
    }
    anchors.thermal = [vx(10), 3.4, 68];
  }

  // =========================================================================
  // 5. CORE MAIN MOTHERBOARD + SIDE MAGNETIC RAILS  (y: -1.4..+1.6, travel 0)
  // =========================================================================

  const core = assembly("core", AX.z, 0, 0);
  {
    const mb = panelY("pcb.main.board", core, [-78, 78], [-0.5, 0.5], [10, 96], { material: "pcb", tone: "hi", r: 3 });
    {
      let bus = "";
      for (let i = 0; i < 10; i++) bus += `M${-62 + i * 4} -30V26L${-48 + i * 4} 34H34`;
      plane(mb, [0, 0.52, 53], FRONT.u, FRONT.v, line(bus, "lo") + text(-48, -36, "TEGRA-MAIN · PCB", 3.4, { tone: "hi", weight: 700, family: MONO }), AX.y);
      plane(mb, [0, -0.52, 53], BACK.u, BACK.v, line(bus, "lo"), NY);
    }

    const chip = (name, X, z, w, h, thick, label, sublabel = "", mat = "gunmetal") => {
      const p = panelY(name, core, [X - w / 2, X + w / 2], [0.5, 0.5 + thick], [z - h / 2, z + h / 2], {
        material: mat,
        tone: "hi",
        r: 0.8,
      });
      const svg =
        `<rect x="${(-w / 2 + 1.2).toFixed(1)}" y="${(-h / 2 + 1.2).toFixed(1)}" width="${(w - 2.4).toFixed(1)}" height="${(h - 2.4).toFixed(1)}" style="fill:none;stroke:#7b828c;stroke-width:.35"/>` +
        text(0, sublabel ? -1.0 : 1.0, label, 2.8, { tone: "lit", weight: 700, family: MONO }) +
        (sublabel ? text(0, 2.8, sublabel, 2.0, { tone: "mid", family: MONO }) : "");
      plane(p, [vx(X), 0.5 + thick + 0.02, z], FRONT.u, FRONT.v, svg, AX.y);
    };

    // Custom NVIDIA Tegra / T239 SoC
    chip("ic.tegra", -12, 55, 22, 22, 1.1, "TEGRA", "CUSTOM SoC");
    // Dual LPDDR5X RAM chips
    chip("ic.ram0", -33, 62, 12, 11, 1.0, "RAM");
    chip("ic.ram1", -33, 48, 12, 11, 1.0, "RAM");
    // Storage module
    chip("ic.nand", -12, 81, 20, 13, 1.0, "256GB", "FLASH", "pcb");
    // Wi-Fi 6 RF Shield
    chip("ic.wifi", -56, 76, 18, 15, 1.0, "WI-FI", "BT 5.3", "chrome");
    // Power management IC
    chip("ic.pmic", -56, 46, 12, 12, 0.9, "PMIC");

    // Game Card Reader Metallic Slot (top right)
    const slot = panelY("slot.card", core, [46, 73], [0.5, 1.6], [68, 96], { material: "chrome", tone: "hi", r: 1 });
    plane(slot, [vx(59.5), 1.62, 82], FRONT.u, FRONT.v, text(0, 1, "GAME CARD", 2.6, { tone: "hi", weight: 700, family: MONO }), AX.y);

    // Dual USB-C Ports (Bottom + Top for Switch 2!)
    box("port.usbc.B", core, [-6, 6], [-1.4, 1.4], [3, 10], { material: "chrome", tone: "hi", r: 0.8 });
    box("port.usbc.T", core, [-6, 6], [-1.4, 1.4], [96, 101], { material: "chrome", tone: "hi", r: 0.8 });

    // Dual Stereo Speakers at bottom left & right (flush below main PCB z=10)
    for (const [tag, X] of [["L", -56], ["R", 56]]) {
      const s = box(`spk.${tag}`, core, [X - 14, X + 14], [-1.4, 1.4], [3.6, 9.8], { material: "gunmetal", tone: "hi", r: 0.9 });
      plane(s, [vx(X), 1.42, 6.7], FRONT.u, FRONT.v, `<circle cx="0" cy="0" r="2.6" style="fill:#b3633e;stroke:#24272c;stroke-width:.4"/><circle cx="0" cy="0" r="1.1" style="fill:#24272c"/>`, AX.y);
    }

    // Left & Right Magnetic / Rail Channels on tablet sides (glow Cyan & Coral in Switch 2!)
    const rL = box("rail.L", core, [-TW, -TW + 2.8], [-5.8, 5.8], [6, H - 6], { material: "accentL", tone: "hi" });
    plane(rL, [vx(-TW) + 0.02, 0, 52], LEFT.u, LEFT.v, line("M-2 -38V38M2 -38V38", "lo") + `<rect x="-1.6" y="-8" width="3.2" height="16" rx="1" style="fill:#d4af37"/>`, AX.x);
    const rR = box("rail.R", core, [TW - 2.8, TW], [-5.8, 5.8], [6, H - 6], { material: "accentR", tone: "hi" });
    plane(rR, [vx(TW) - 0.02, 0, 52], RIGHT.u, RIGHT.v, line("M-2 -38V38M2 -38V38", "lo") + `<rect x="-1.6" y="-8" width="3.2" height="16" rx="1" style="fill:#d4af37"/>`, NX);

    anchors.cpu = [vx(-12), 1.6, 55];
  }

  // =========================================================================
  // 6. GAME CARD (Interactive Feature G: pops out of top-right slot!)
  // =========================================================================

  const cardEject = T.group("card.eject", { parent: root, slide: { direction: AX.z, travel: 34 } });
  groups["card.eject"] = cardEject;
  const cardLift = assembly("card.lift", AX.z, 46, 0.02, cardEject);
  {
    const gc = panelY("gamecard", cardLift, [50, 69], [-3.2, -1.8], [74, 102], { material: "signal", tone: "hi", r: 1.5 });
    plane(
      gc,
      [vx(59.5), -1.78, 88],
      FRONT.u,
      FRONT.v,
      `<rect x="-7.5" y="-10" width="15" height="17" rx="1" style="fill:#f7f4ec"/>` +
        text(0, -3, "SWITCH", 2.4, { tone: "hi", weight: 800 }) +
        text(0, 2.5, "GAME CARD", 1.8, { tone: "mid", family: MONO }),
      AX.y,
    );
    anchors.card = [vx(59.5), -2.5, 96];
  }

  // =========================================================================
  // 7. 5220mAh LI-ION BATTERY & REAR COPPER FOIL  (y: -5.4..-1.8)
  // =========================================================================

  const foilG = assembly("back.foil", NY, 34, 0.22);
  panelY("back.foil", foilG, [4, 44], [-3.4, -2.2], [20, 82], { material: "copper", tone: "hi", r: 2 });

  const battG = assembly("battery", NY, 56, 0.14);
  {
    const b = panelY("battery.cell", battG, [-72, -4], [-5.4, -1.8], [16, 76], { material: "rubber", tone: "hi", r: 2.5 });
    plane(
      b,
      [vx(-38), -5.42, 46],
      BACK.u,
      BACK.v,
      `<rect x="-29" y="-23" width="58" height="46" rx="2" style="fill:none;stroke:#686c74;stroke-width:.5"/>` +
        text(0, -10, "LI-ION BATTERY", 4.4, { tone: "lit", weight: 700, family: MONO }) +
        text(0, -2, "3.7V · 5220 mAh · 19.3 Wh", 3.1, { tone: "mid", family: MONO }) +
        text(0, 8, "RECHARGEABLE PACK", 2.6, { tone: "mid", family: MONO }),
      NY,
    );
    anchors.battery = [vx(-38), -5.4, 46];
  }

  // =========================================================================
  // 8. BACK SHELL & HINGED KICKSTAND (Interactive Feature K: flips open 55°!)
  // =========================================================================

  const backG = assembly("shell.back", NY, 96, 0.05);
  {
    const bf = panelY("back.face", backG, [-TW, TW], [back, -6.2], [0, H], { material: "slate", tone: "hi", r: 4, crease: "faint" });
    {
      // Iconic Switch Joy-Con interlocking silhouette logo + rear intake vents
      const logo =
        `<path d="M-14 -16H-4A2 2 0 0 1 -2 -14V6A2 2 0 0 1 -4 8H-14A6 6 0 0 1 -20 2V-10A6 6 0 0 1 -14 -16Z" style="fill:none;stroke:#9ea4ae;stroke-width:1.8"/>` +
        `<circle cx="-11" cy="-9" r="2.4" style="fill:#9ea4ae"/>` +
        `<path d="M4 -16H14A6 6 0 0 1 20 -10V2A6 6 0 0 1 14 8H4A2 2 0 0 1 2 6V-14A2 2 0 0 1 4 -16Z" style="fill:#9ea4ae"/>` +
        `<circle cx="11" cy="-2" r="2.4" style="fill:#3a3e44"/>` +
        `<text class="sw-gen-2" style="opacity:0;fill:#e2e8f0;font-family:${FONT};font-weight:900" font-size="14" x="24" y="6">2</text>`;
      let vents = "";
      for (let i = 0; i < 7; i++) vents += `<rect x="${-46 + i * 4.5}" y="38" width="2.2" height="5.5" rx="0.8" style="fill:#181a1d"/>`;
      plane(bf, [0, back - 0.02, 52], BACK.u, BACK.v, logo + vents, NY);
    }
    box("back.rim.B", backG, [-TW + 4, TW - 4], [-6.2, -2.2], [0, 3], { material: "slate", tone: "hi", crease: "faint" });
    box("back.rim.TL", backG, [-TW + 4, 46], [-6.2, -2.2], [H - 3, H], { material: "slate", tone: "hi", crease: "faint" });
    box("back.rim.TR", backG, [73, TW - 4], [-6.2, -2.2], [H - 3, H], { material: "slate", tone: "hi", crease: "faint" });

    // Hinged Rear Kickstand (pivots outward -y around z=50 via NX axis!)
    const kickHinge = hinge("kick.hinge", backG, [0, back, 50], NX, [0, 58]);
    const ks = panelY("kickstand", kickHinge, [-72, 72], [back - 1.0, back], [8, 50], { material: "slate", tone: "hi", r: 3 });
    {
      // 3 Generation Kickstand visual markings!
      const k0 = `<g class="sw-gen-0"><rect x="38" y="-19" width="20" height="38" rx="2" style="fill:#4b5058;stroke:#9ea4ae;stroke-width:.7"/><text font-size="2.6" text-anchor="middle" style="fill:#b8bec8;font-family:${MONO}" x="48" y="2">STAND</text></g>`;
      const k1 = `<g class="sw-gen-1" style="opacity:0"><rect x="-68" y="-19" width="136" height="38" rx="2.5" style="fill:#ecebe6;stroke:#8b8a84;stroke-width:.8"/><text font-size="3.2" text-anchor="middle" style="fill:#4b4e54;font-family:${MONO}" x="0" y="2">WIDE OLED STAND</text></g>`;
      const k2 = `<g class="sw-gen-2" style="opacity:0"><path d="M-64 -19H-52V10H52V-19H64V19H-64Z" style="fill:#7c838d;stroke:#24272c;stroke-width:.7"/><text font-size="2.8" text-anchor="middle" style="fill:#dbe2ec;font-family:${MONO}" x="0" y="16">U-HINGE METAL STAND</text></g>`;
      plane(ks, [0, back - 1.02, 29], BACK.u, BACK.v, k0 + k1 + k2, NY);
    }
    anchors.back = [0, back - 1.0, 52];
  }

  // =========================================================================
  // 9. LEFT & RIGHT JOY-CONS  (Interactive Feature J: Detach! + Explode Open!)
  // =========================================================================

  const buildJoyCon = (side) => {
    const isL = side === "L";
    const sgn = isL ? -1 : 1;
    const mat = isL ? "joyL" : "joyR";
    const acc = isL ? "accentL" : "accentR";
    const dirOut = isL ? AX.x : NX; // Left Joy-Con is at +x local -> moves +x; Right is -x -> moves -x
    const X0 = isL ? -(TW + GAP + JW) : TW + GAP;
    const X1 = isL ? -(TW + GAP) : TW + GAP + JW;
    const Xc = (X0 + X1) / 2;
    const shellX0 = isL ? X0 : X0 + 2;
    const shellX1 = isL ? X1 - 2 : X1;
    const railX0 = isL ? X1 - 2 : X0;
    const railX1 = isL ? X1 : X0 + 2;
    // Viewer front view corner radii [rBR, rTR, rTL, rBL]
    const radii = isL ? [0, 0, 16, 16] : [16, 16, 0, 0];

    const detach = T.group(`joy${side}.detach`, { parent: root, slide: { direction: dirOut, travel: 22 } });
    groups[`joy${side}.detach`] = detach;
    const exp = assembly(`joy${side}.explode`, dirOut, 60, 0.03, detach);

    // Connector rail strip (Cyan left / Coral right in Switch 2!)
    box(`joy${side}.rail`, exp, [railX0, railX1], [-5.5, 5.5], [8, H - 8], { material: acc, tone: "hi" });

    // Shoulder Trigger (L / R) sitting cleanly between front/back split planes
    box(`joy${side}.shoulder`, exp, [Xc - 9, Xc + 9], [-1.3, 1.3], [H, H + 2.4], { material: "rubber", tone: "hi", r: 0.8 });

    // Internal Joy-Con Electronics (revealed when Joy-Con shells split open!)
    panelY(`joy${side}.pcb`, exp, [Xc - 11, Xc + 11], [-0.4, 0.5], [34, 88], { material: "pcb", tone: "hi", r: 2 });
    // HD Rumble Linear Actuator (in bottom cavity below Joy-Con PCB, just like real Joy-Con!)
    box(`joy${side}.rumble`, exp, [Xc - 7, Xc + 7], [-1.4, 1.4], [16, 32], { material: "copper", tone: "hi", r: 1.0 });
    // Internal Joy-Con Li-ion cell
    box(`joy${side}.batt`, exp, [Xc - 8, Xc + 8], [-1.4, -0.4], [40, 74], { material: "rubber", tone: "hi", r: 0.3 });

    // Front Joy-Con Shell (splits forward +y once clear of tablet!)
    const jFront = assembly(`joy${side}.front`, AX.y, 26, 0.16, exp);
    panelY(`joy${side}.front`, jFront, [shellX0, shellX1], [1.6, front], [0, H], { material: mat, tone: "hi", radii, crease: "faint" });

    // Back Joy-Con Shell (splits backward -y once clear of tablet!)
    const jBack = assembly(`joy${side}.back`, NY, 26, 0.16, exp);
    panelY(`joy${side}.back`, jBack, [shellX0, shellX1], [back, -1.6], [0, H], { material: mat, tone: "hi", radii, crease: "faint" });

    // Front Controls (stick + face buttons, parented to jFront with subtle forward lift!)
    const jCtrl = assembly(`joy${side}.ctrl`, AX.y, 18, 0.06, jFront);

    // Analog Stick (Left at z=74, Right at z=44) with Switch-2 Cyan/Coral under-stick accent ring!
    const sz = isL ? 74 : 44;
    const SF = frame([vx(Xc), front, sz], AX.y, AX.z);
    round(`joy${side}.stickRing`, jCtrl, SF, 0, 1.4, 7.6, { material: acc, tone: "hi" });
    round(`joy${side}.stickStem`, jCtrl, SF, 1.4, 4.2, 3.2, { material: "gunmetal", tone: "hi" });
    const cap = round(`joy${side}.stickCap`, jCtrl, SF, 4.2, 5.8, [7.2, 6.8], { material: "rubber", tone: "hi" });
    plane(cap, [vx(Xc), front + 5.82, sz], FRONT.u, FRONT.v, `<circle r="4.8" style="fill:none;stroke:#686c74;stroke-width:.45"/>`, AX.y);

    // 4 Face Buttons (D-buttons on Left at z=44, A/B/X/Y on Right at z=74)
    const bz = isL ? 44 : 74;
    const labels = isL ? ["▲", "▼", "◀", "▶"] : ["X", "B", "Y", "A"];
    const offsets = [[0, 8.2], [0, -8.2], [-8.2, 0], [8.2, 0]];
    offsets.forEach(([dx, dz], i) => {
      const b = round(`joy${side}.btn.${i}`, jCtrl, frame([vx(Xc + dx), front, bz + dz], AX.y, AX.z), 0, 2.0, 3.1, { material: "rubber", tone: "hi" });
      plane(b, [vx(Xc + dx), front + 2.02, bz + dz], FRONT.u, FRONT.v, text(0, 1.1, labels[i], 3.0, { tone: "lit", weight: 700 }), AX.y);
    });

    // Minus (-) or Plus (+) button near top inner edge
    const mpX = isL ? X1 - 8 : X0 + 8;
    const mp = box(`joy${side}.mp`, jCtrl, [mpX - 3, mpX + 3], [front, front + 1.5], [91, 93], { material: "rubber", tone: "hi" });
    if (!isL) box(`joy${side}.plusV`, jCtrl, [mpX - 1, mpX + 1], [front, front + 1.5], [93, 95], { material: "rubber", tone: "hi" });
    if (!isL) box(`joy${side}.plusV2`, jCtrl, [mpX - 1, mpX + 1], [front, front + 1.5], [89, 91], { material: "rubber", tone: "hi" });

    // Capture button (Left) / HOME button + NEW Switch 2 C-Button (Right!)
    const lowX = isL ? X1 - 9 : X0 + 9;
    if (isL) {
      const capBtn = box("joyL.capture", jCtrl, [lowX - 3, lowX + 3], [front, front + 1.5], [20, 26], { material: "rubber", tone: "hi", r: 0.5 });
      plane(capBtn, [vx(lowX), front + 1.52, 23], FRONT.u, FRONT.v, `<circle r="1.7" style="fill:none;stroke:#9aa0a8;stroke-width:.4"/>`, AX.y);
    } else {
      const home = round("joyR.home", jCtrl, frame([vx(lowX), front, 26], AX.y, AX.z), 0, 1.5, 3.1, { material: "rubber", tone: "hi" });
      plane(home, [vx(lowX), front + 1.52, 26], FRONT.u, FRONT.v, `<path d="M-1.5 0.3L0 -1.3L1.5 0.3V1.5H-1.5Z" style="fill:#9aa0a8"/>`, AX.y);
      // Signature Switch 2 C-Button right below HOME!
      const cbtn = box("joyR.cbtn", jCtrl, [lowX - 2.8, lowX + 2.8], [front, front + 1.5], [14, 19.6], { material: "rubber", tone: "hi", r: 0.5 });
      plane(
        cbtn,
        [vx(lowX), front + 1.52, 16.8],
        FRONT.u,
        FRONT.v,
        `<g class="sw-c-label" style="opacity:0">${text(0, 1.2, "C", 3.4, { tone: "lit", weight: 800 })}</g>`,
        AX.y,
      );
    }

    anchors[`joy${side}`] = [vx(Xc), front + 3, 56];
    anchors[`rail${side}`] = [vx(isL ? -TW : TW), 0, 56];
  };

  buildJoyCon("L");
  buildJoyCon("R");

  anchors.body = [0, 0, 52];

  // Verify feature poses for ordering proof
  for (let i = 0; i <= 6; i++) {
    features.push({
      "joyL.detach": (i / 6) * 22,
      "joyR.detach": (i / 6) * 22,
      "kick.hinge": (i / 6) * 55,
      "card.eject": (i / 6) * 34,
    });
  }

  return { parts, groups, explode, root, anchors, features, counts: { gens: 3 } };
}

export function explodeValues(explode, apart, { stretch = 0.55 } = {}) {
  const out = {};
  for (const { name, travel, delay } of explode) {
    const t = Math.max(0, Math.min(1, (apart - delay * stretch) / (1 - stretch)));
    out[name] = travel * t * t * (3 - 2 * t);
  }
  return out;
}
