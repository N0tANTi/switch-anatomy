export const FILM = {
  fig: "Fig 1",
  title: "Nintendo Switch · 3-Gen Evolution",
  radius: 222,
  label:
    "Three generations of Nintendo Switch built from real millimetre geometry: 2017 Neon Blue/Red Switch, 2021 Snow White OLED with slim bezel and wide stand, and 2025 Obsidian Switch 2 with 7.9-inch display, magnetic Cyan/Coral Joy-Con 2 rails, C-button, copper heatpipe, centrifugal cooling fan and Tegra motherboard.",
  bounds: [
    [-195, 195],
    [-125, 145],
    [-10, 165],
  ],
};

export const FIGURE = {
  title: "Nintendo Switch · 2017 → OLED → Switch 2",
  start: { yaw: -28, pitch: 16 },
  label:
    "A three-generation Nintendo Switch anatomy built from {parts} convex parts across {assemblies} assemblies: Switch (2017), Switch OLED (2021) and Switch 2 (2025). Includes detachable Joy-Cons with internal HD Rumble and batteries, hinged kickstand, ejectable Game Card, copper heatpipe, radial cooling fan, Tegra motherboard and 5220mAh battery.",
  keys: [
    { mark: "raised", label: "3 Generations (press V): 2017 Neon → 2021 White OLED → 2025 Obsidian Switch 2" },
    { mark: "lit", label: "Tablet Internals: Display, Copper Heatpipe, Centrifugal Fan, Tegra PCB, 5220mAh" },
    { mark: "edge", label: "Modular Parts: Magnetic Joy-Cons (J), Hinged Stand (K), Game Card (G)" },
  ],
  caption:
    "{parts} convex parts at real 242 × 16 × 104 mm scale. Drag to turn, hover to explode into {assemblies} assemblies, or press V (Switch → OLED → Switch 2), J (detach Joy-Cons), K (kickstand) and G (game card).",
};

export const FEATURE_DEFAULTS = { gen: 0, joycon: 0, stand: 0, card: 0, sweep: 0, glitch: 0 };

export const FEATURE_KEYS = [
  { key: "v", channel: "gen", name: "gen", unit: "", values: [0, 1, 2], ease: 0.25, verb: "cycles Switch → OLED → Switch 2" },
  { key: "j", channel: "joycon", name: "joycon", unit: "", values: [0, 1], ease: 0.26, tour: [0.14, 0.34], verb: "detaches the Joy-Cons" },
  { key: "k", channel: "stand", name: "stand", unit: "°", values: [0, 55], ease: 0.26, verb: "flips open the kickstand" },
  { key: "g", channel: "card", name: "card", unit: "", values: [0, 1], ease: 0.24, verb: "ejects the Game Card" },
];

const clamp01 = (x) => Math.max(0, Math.min(1, x));

export function featureValues(s, values) {
  return {
    ...values,
    "joyL.detach": 22 * clamp01(s.joycon),
    "joyR.detach": 22 * clamp01(s.joycon),
    "kick.hinge": Math.max(0, Math.min(58, s.stand)),
    "card.eject": 34 * clamp01(s.card),
  };
}

export function featureTravel(a, b) {
  return Math.max(
    Math.abs(b.joycon - a.joycon) * 28,
    Math.abs(b.stand - a.stand) * 0.9,
    Math.abs(b.card - a.card) * 34,
    Math.abs((b.gen ?? 0) - (a.gen ?? 0)) * 24,
  );
}
