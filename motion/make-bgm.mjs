// Evolving 3-Generation Nintendo Switch Electronic/Chiptune BGM + Iconic Switch CLICK! SFX
// Act 1 (0–4.2s): Bright Switch Pop-Synth | Act 2 (4.2–7.7s): Shimmering OLED Arcade | Act 3 (7.7–16s): Next-Gen Switch 2 Electro-Synth
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const outPath = resolve(process.argv[2] ?? "out/bgm.wav");
const DURATION = Number(process.argv[3] ?? 16.0);
const SR = 44100;
const N = Math.ceil(SR * DURATION);
const L = new Float32Array(N);
const R = new Float32Array(N);

const midiFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);
const pulse = (ph, d = 0.25) => ((ph % 1 + 1) % 1 < d ? 1 : -1);
const saw = (ph) => 2 * ((ph % 1 + 1) % 1) - 1;
const sine = (ph) => Math.sin(2 * Math.PI * ph);
const tri = (ph) => {
  const p = (ph % 1 + 1) % 1;
  return p < 0.5 ? 4 * p - 1 : 3 - 4 * p;
};

const noiseBuf = new Float32Array(16384);
{
  let reg = 0x5a3f;
  for (let i = 0; i < noiseBuf.length; i++) {
    const bit = ((reg >> 0) ^ (reg >> 2)) & 1;
    reg = (reg >> 1) | (bit << 14);
    noiseBuf[i] = (reg & 1) ? 1 : -1;
  }
}

function addTone({ t0, dur, f0, f1 = f0, type = "pulse25", vol = 0.2, pan = 0, attack = 0.004, release = 0.03, vibHz = 0, vibDepth = 0 }) {
  const i0 = Math.max(0, Math.floor(t0 * SR));
  const i1 = Math.min(N, Math.floor((t0 + dur) * SR));
  let ph = 0;
  const gL = vol * Math.cos(((pan + 1) * Math.PI) / 4);
  const gR = vol * Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = i0; i < i1; i++) {
    const lt = (i - i0) / SR;
    const u = lt / dur;
    let freq = f0 + (f1 - f0) * u;
    if (vibHz > 0) freq *= 1 + Math.sin(2 * Math.PI * vibHz * lt) * vibDepth;
    ph += freq / SR;
    let s = 0;
    if (type === "pulse25") s = pulse(ph, 0.25);
    else if (type === "pulse50") s = pulse(ph, 0.5);
    else if (type === "saw") s = saw(ph);
    else if (type === "sine") s = sine(ph);
    else if (type === "tri") s = tri(ph);
    else if (type === "noise") s = noiseBuf[Math.floor(ph * 20) % noiseBuf.length];
    let env = 1;
    if (lt < attack) env = lt / attack;
    else if (lt > dur - release) env = Math.max(0, (dur - lt) / release);
    L[i] += s * env * gL;
    R[i] += s * env * gR;
  }
}

// Iconic Nintendo Switch "CLICK!" Sound Effect (crisp wooden/plastic snap + resonant harmonic)
function addSwitchClick(t0, boost = 1.0) {
  addTone({ t0, dur: 0.022, f0: 1950, f1: 720, type: "sine", vol: 0.34 * boost, attack: 0.001, release: 0.015 });
  addTone({ t0, dur: 0.014, f0: 3400, f1: 1400, type: "noise", vol: 0.18 * boost, attack: 0.0005, release: 0.01 });
  addTone({ t0: t0 + 0.024, dur: 0.042, f0: 1180, f1: 520, type: "tri", vol: 0.32 * boost, attack: 0.001, release: 0.032 });
  addTone({ t0: t0 + 0.024, dur: 0.035, f0: 2450, f1: 1850, type: "sine", vol: 0.22 * boost, attack: 0.001, release: 0.028 });
}

// Upbeat 136 BPM Modern Nintendo Synth-Pop / Chiptune Evolution
const BPM = 136;
const STEP = 60 / BPM / 4; // 16th note
const totalSteps = Math.floor(DURATION / STEP);

// Bright F major / D minor Nintendo upbeat progression:
// Fmaj7 -> G6 -> Em7 -> Am7 -> Dm7 -> G7 -> Cmaj7 -> C7
const CHORDS = [
  [65, 69, 72, 76], // Fmaj7
  [67, 71, 74, 76], // G6
  [64, 67, 71, 74], // Em7
  [69, 72, 76, 79], // Am7
  [62, 65, 69, 72], // Dm7
  [67, 71, 74, 77], // G7
  [60, 64, 67, 71], // Cmaj7
  [60, 64, 67, 70], // C7 lift
];
const BASS = [
  41, 41, 53, 41, 43, 43, 55, 43, // F -> G
  40, 40, 52, 40, 45, 45, 57, 45, // Em -> Am
  38, 38, 50, 38, 43, 43, 55, 43, // Dm -> G
  36, 36, 48, 36, 36, 43, 48, 52, // C
];

const MELODY_1 = [
  77, 0, 76, 77, 81, 0, 79, 0,
  76, 0, 74, 76, 79, 76, 72, 0,
  74, 0, 72, 74, 77, 0, 79, 0,
  81, 79, 76, 74, 72, 0, 79, 0,
];
const MELODY_2 = [
  84, 0, 81, 84, 88, 0, 86, 84,
  83, 0, 79, 83, 86, 0, 84, 83,
  81, 0, 77, 81, 84, 0, 86, 84,
  88, 86, 84, 83, 84, 0, 91, 0,
];

for (let s = 0; s < totalSteps; s++) {
  const t = s * STEP;
  if (t >= DURATION - 1.15) break;
  const era = t < 4.2 ? 0 : t < 7.8 ? 1 : 2; // 0: Switch 2017, 1: OLED, 2: Switch 2
  const bar = Math.floor(s / 16) % CHORDS.length;
  const chord = CHORDS[bar];

  // Sparkling chord arpeggios (brighter in OLED, fuller saw+sine in Switch 2!)
  const arpNote = chord[s % chord.length] + (era >= 1 ? 12 : 0);
  addTone({
    t0: t,
    dur: STEP * 0.85,
    f0: midiFreq(arpNote),
    type: era === 0 ? "sine" : era === 1 ? "pulse50" : "saw",
    vol: era === 0 ? 0.11 : era === 1 ? 0.085 : 0.075,
    pan: (s % 2 ? 0.4 : -0.4),
    attack: 0.003,
    release: 0.035,
  });

  // Bouncy bassline (triangle in 2017/OLED -> punchier sub + saw bass in Switch 2!)
  if (s % 2 === 0) {
    const bNote = BASS[Math.floor(s / 2) % BASS.length];
    addTone({ t0: t, dur: STEP * 1.7, f0: midiFreq(bNote), type: "tri", vol: 0.24, attack: 0.003, release: 0.035 });
    if (era === 2) {
      addTone({ t0: t, dur: STEP * 1.2, f0: midiFreq(bNote + 12), type: "saw", vol: 0.065, attack: 0.002, release: 0.04 });
    }
  }

  // Catchy lead melody
  if (s % 2 === 0) {
    const mNote = (era === 2 ? MELODY_2 : MELODY_1)[Math.floor(s / 2) % 32];
    if (mNote > 0) {
      addTone({
        t0: t,
        dur: STEP * 1.8,
        f0: midiFreq(mNote),
        type: era === 0 ? "pulse25" : era === 1 ? "sine" : "pulse25",
        vol: era === 1 ? 0.21 : 0.15,
        pan: -0.12,
        attack: 0.004,
        release: 0.045,
        vibHz: 5.8,
        vibDepth: 0.005,
      });
      if (era >= 1) {
        addTone({ t0: t, dur: STEP * 1.4, f0: midiFreq(mNote + 12), type: "sine", vol: 0.06, pan: 0.2, attack: 0.005, release: 0.04 });
      }
    }
  }

  // Crisp electronic drums
  const beatPos = s % 16;
  if (beatPos === 0 || beatPos === 6 || beatPos === 8 || (era === 2 && beatPos === 14)) {
    addTone({ t0: t, dur: 0.09, f0: 150, f1: 42, type: "sine", vol: 0.30, attack: 0.001, release: 0.045 });
  }
  if (beatPos === 4 || beatPos === 12) {
    addTone({ t0: t, dur: 0.10, f0: 820, f1: 260, type: "noise", vol: 0.14, pan: 0.08, attack: 0.001, release: 0.07 });
    addTone({ t0: t, dur: 0.045, f0: 250, f1: 120, type: "tri", vol: 0.11, attack: 0.001, release: 0.025 });
  } else if (s % 2 === 1) {
    addTone({ t0: t, dur: 0.028, f0: 2800, f1: 2300, type: "noise", vol: 0.04, pan: 0.25, attack: 0.001, release: 0.018 });
  }
}

// =========================================================================
// BEAT-SYNCED SWITCH SFX & EVOLUTION MORPHS
// =========================================================================

// Whip whooshes
for (const tw of [1.45, 2.42, 5.54, 9.52]) {
  addTone({ t0: tw, dur: 0.18, f0: 320, f1: 1350, type: "noise", vol: 0.085, attack: 0.02, release: 0.1 });
  addTone({ t0: tw, dur: 0.15, f0: 380, f1: 920, type: "sine", vol: 0.09, attack: 0.01, release: 0.08 });
}

// Act 1 Joy-Con Detach + Iconic SWITCH CLICK! (t=2.80 detach, t=3.66 SNAP CLICK!)
addTone({ t0: 2.82, dur: 0.11, f0: 460, f1: 880, type: "sine", vol: 0.16, attack: 0.005, release: 0.05 });
addSwitchClick(3.64, 1.15);

// ★ MORPH #1 (2017 -> 2021 Switch OLED): Shimmering Crystal Rising Arpeggio (t=3.95..4.65)
[72, 76, 79, 84, 88, 91].forEach((m, i) => {
  addTone({ t0: 3.95 + i * 0.085, dur: 0.24, f0: midiFreq(m), type: "sine", vol: 0.20, pan: -0.3 + i * 0.12, attack: 0.004, release: 0.14 });
});
addTone({ t0: 4.0, dur: 0.5, f0: 400, f1: 2600, type: "noise", vol: 0.08, attack: 0.08, release: 0.22 });

// ★ MORPH #2 (2021 OLED -> 2025 Switch 2!): Dramatic Magnetic Power-Up + Dual Click (t=7.35..8.30)
[69, 72, 76, 79, 81, 84, 88, 93, 96].forEach((m, i) => {
  addTone({ t0: 7.36 + i * 0.075, dur: 0.22, f0: midiFreq(m), type: "pulse25", vol: 0.19, pan: -0.4 + i * 0.1, attack: 0.003, release: 0.12 });
});
addTone({ t0: 7.42, dur: 0.65, f0: 280, f1: 2800, type: "noise", vol: 0.11, attack: 0.08, release: 0.26 });
addSwitchClick(8.26, 1.25);

// Switch 2 Magnetic Detach & Snap Click (t=8.65 & t=10.30)
addTone({ t0: 8.65, dur: 0.12, f0: 540, f1: 1120, type: "sine", vol: 0.17, attack: 0.004, release: 0.06 });
addSwitchClick(10.30, 1.15);

// EXPLODE! High-tech layered burst (t=10.85..11.45)
[60, 67, 72, 76, 84, 88].forEach((m, i) => {
  addTone({ t0: 10.85 + i * 0.065, dur: 0.3, f0: midiFreq(m), f1: midiFreq(m + 2), type: "sine", vol: 0.18, pan: (i % 2 ? 0.45 : -0.45), attack: 0.005, release: 0.18 });
});
addTone({ t0: 10.86, dur: 0.46, f0: 260, f1: 1850, type: "noise", vol: 0.11, attack: 0.04, release: 0.26 });

// IMPLODE Swoosh + Iconic Double "SWITCH CLICK!" Finale (t=14.60) + Warm Cmaj9 Chord Ring!
addTone({ t0: 14.05, dur: 0.5, f0: 1600, f1: 240, type: "noise", vol: 0.09, attack: 0.05, release: 0.12 });
addSwitchClick(14.58, 1.35);
[72, 76, 79, 83, 86].forEach((m, i) => {
  addTone({ t0: 14.62 + i * 0.015, dur: 1.15, f0: midiFreq(m), type: "sine", vol: 0.14, pan: -0.3 + i * 0.15, attack: 0.004, release: 1.0 });
});

// Soft limiter + fade-out last 0.25s + write 16-bit Stereo WAV
const fadeN = Math.floor(SR * 0.25);
for (let i = 0; i < N; i++) {
  const fade = i > N - fadeN ? (N - i) / fadeN : 1;
  L[i] = Math.tanh(L[i] * 1.15) * 0.88 * fade;
  R[i] = Math.tanh(R[i] * 1.15) * 0.88 * fade;
}

const dataBytes = N * 4;
const buf = Buffer.alloc(44 + dataBytes);
buf.write("RIFF", 0);
buf.writeUInt32LE(36 + dataBytes, 4);
buf.write("WAVE", 8);
buf.write("fmt ", 12);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20);
buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 4, 28);
buf.writeUInt16LE(4, 32);
buf.writeUInt16LE(16, 34);
buf.write("data", 36);
buf.writeUInt32LE(dataBytes, 40);
for (let i = 0; i < N; i++) {
  buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4);
  buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(R[i] * 32767))), 44 + i * 4 + 2);
}

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, buf);
console.log(`wrote ${outPath} · ${DURATION}s stereo Switch evolution BGM (${(buf.length / 1024).toFixed(0)} KB)`);
