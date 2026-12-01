import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../kit/iso-kit.mjs";
import { turnScript } from "../scripts/inline-kit.mjs";
import { scene, PAGE_HELPERS } from "./scene.mjs";
import { FILM, FIGURE, FEATURE_KEYS } from "./film.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--light") ? "light" : "dark";
const W = 640;
const H = 600;
const S = scene({ W, H, radius: FILM.radius, pad: 4 });
const counts = { parts: S.out.report.parts, assemblies: S.obj.explode.length, ...(S.obj.counts ?? {}) };
const fill = (text) => text.replace(/\{(\w+)\}/g, (_, key) => counts[key] ?? `{${key}}`);
const keyList = FEATURE_KEYS.map((f) => f.key.toUpperCase()).join(" · ");
const keySpeech = FEATURE_KEYS.map((f) => `${f.key.toUpperCase()} ${f.verb}`).join(", ");
const css = `${S.out.css}
.ar-stage{cursor:grab;outline:none;touch-action:none}
.ar-stage:active{cursor:grabbing}
.ar-stage:focus-visible{box-shadow:0 0 0 1px var(--anatomy-mid)}
.iso-face-text[data-tone="lit"]{fill:var(--anatomy-lit)}
.iso-face-text[data-tone="mid"]{fill:var(--anatomy-mid)}
/* Gen 1: Switch OLED (2021) — Snow White Joy-Cons */
.ar-stage[data-gen="1"] [data-mat="joyL"],.ar-stage[data-gen="1"] [data-mat="joyR"]{--anatomy-paper:#f4f3f1;--anatomy-face:#faf9f7;--anatomy-top:#ffffff;--anatomy-shade-0:#d6d4d0;--anatomy-shade-1:#e2e0dc;--anatomy-shade-2:#eeece8;--anatomy-shade-3:#f7f6f3;--anatomy-hi:#4a4844;--anatomy-mid:#8f8c86;--anatomy-lo:#bebbb5;--anatomy-faint:#dbd8d2}
/* Gen 2: Switch 2 (2025) — Obsidian Black Joy-Con 2 + Glowing Cyan/Coral Magnetic Accents */
.ar-stage[data-gen="2"] [data-mat="joyL"],.ar-stage[data-gen="2"] [data-mat="joyR"]{--anatomy-paper:#282b30;--anatomy-face:#32363d;--anatomy-top:#444952;--anatomy-shade-0:#1b1d21;--anatomy-shade-1:#23262b;--anatomy-shade-2:#2c3037;--anatomy-shade-3:#363b44;--anatomy-hi:#0c0e10;--anatomy-mid:#1f2228;--anatomy-lo:#363b44;--anatomy-faint:#4f5662}
.ar-stage[data-gen="2"] [data-mat="slate"]{--anatomy-paper:#22252a;--anatomy-face:#2b2f36;--anatomy-top:#3a3f48;--anatomy-shade-0:#16181c;--anatomy-shade-1:#1d2025;--anatomy-shade-2:#252930;--anatomy-shade-3:#2f343d;--anatomy-hi:#0a0b0d;--anatomy-mid:#1c1f24;--anatomy-lo:#30353d;--anatomy-faint:#484f5a}
.ar-stage[data-gen="2"] [data-mat="accentL"]{--anatomy-paper:#00c8f0;--anatomy-face:#24d6fa;--anatomy-top:#6ce6ff;--anatomy-shade-0:#0090b2;--anatomy-shade-1:#00a8cf;--anatomy-shade-2:#00bee8;--anatomy-shade-3:#35d8fa;--anatomy-hi:#044254;--anatomy-mid:#0c7594;--anatomy-lo:#38aed1;--anatomy-faint:#7ad5ed}
.ar-stage[data-gen="2"] [data-mat="accentR"]{--anatomy-paper:#ff5a52;--anatomy-face:#ff736c;--anatomy-top:#ff9c96;--anatomy-shade-0:#c22d27;--anatomy-shade-1:#db3d36;--anatomy-shade-2:#f24e46;--anatomy-shade-3:#ff736c;--anatomy-hi:#5c0d0a;--anatomy-mid:#a32520;--anatomy-lo:#d6544e;--anatomy-faint:#f28f8a}
.ar-stage[data-gen="0"] .sw-gen-0{opacity:1!important}.ar-stage[data-gen="0"] .sw-gen-1,.ar-stage[data-gen="0"] .sw-gen-2,.ar-stage[data-gen="0"] .sw-c-label{opacity:0!important}
.ar-stage[data-gen="1"] .sw-gen-1{opacity:1!important}.ar-stage[data-gen="1"] .sw-gen-0,.ar-stage[data-gen="1"] .sw-gen-2,.ar-stage[data-gen="1"] .sw-c-label{opacity:0!important}
.ar-stage[data-gen="2"] .sw-gen-2,.ar-stage[data-gen="2"] .sw-c-label{opacity:1!important}.ar-stage[data-gen="2"] .sw-gen-0,.ar-stage[data-gen="2"] .sw-gen-1{opacity:0!important}`;
const halo = `<ellipse cx="${W / 2}" cy="${H * 0.72}" rx="${W * 0.17}" ry="${H * 0.022}" class="iso-halo" style="filter:blur(8px)"/>`;
const aria = `${FIGURE.title}: drag to turn it, hover to take it apart; arrow keys turn it, A takes it apart${keySpeech ? `, ${keySpeech}` : ""}`;
const stage = `<div class="iso-stage iso-turn ar-stage" tabindex="0" role="slider" aria-label="${aria}" aria-valuetext="assembled">${k.figureSvg({ width: W, height: H, label: fill(FIGURE.label), body: halo })}${S.out.layerSvg("live", { width: W, height: H })}</div>`;
const body = k.plateHtml({
  fig: "Fig 1",
  title: FIGURE.title,
  hint: `Drag to turn · hover to take apart${keyList ? ` · ${keyList}` : ""}`,
  readout: "",
  keys: FIGURE.keys,
  caption: fill(FIGURE.caption),
  body: `<style>${css}</style>${stage}`,
});
const film = readFileSync(join(HERE, "film.mjs"), "utf8").replace(/^export /gm, "");
const DATA = { turn: S.out.data, explode: S.obj.explode, basis: S.basis, parts: counts.parts };
const LIVE = readFileSync(join(HERE, "live.js"), "utf8")
  .replace("__DATA__", JSON.stringify(DATA))
  .replace("__HELPERS__;", PAGE_HELPERS)
  .replace("__FILM__;", film);
const page = k.pageHtml({ title: FIGURE.title, theme, body, script: turnScript() + LIVE, width: 700 });
const name = `figure${theme === "light" ? "-light" : ""}.html`;
writeFileSync(join(HERE, name), page);
console.log(`wrote ${name} · ${(page.length / 1024).toFixed(0)} KB · ${counts.parts} parts · ${counts.assemblies} assemblies · build ${S.seconds.toFixed(1)} s`);
