// Daftar tokoh DMV: Dead Men Vote versi kartun bulat. Deskripsi tokoh: CERITA-PEMILU.md bagian 4.
import { seal } from "./zama";
import * as T from "three";
import { G, M, V, bake, blob, canvasTex, detail, dir, flat, joint, metal, noCast, soft, star, stick, tube, cylinder, rounded, torus } from "./geo";
import {
  addHead, beard, belt, bowtie, bun, buttons, clerkVisor, collar, cowboyHat, flatCap, glasses, hairCap, hairCurls, human, labCoat,
  minerHelmet, mustache, sash, satchel, scarf, suspenders, topHat, vial, type Rig,
} from "./rig";

const LIGHT = { skin: "#ffd2ad", nose: "#ffb48e" };
const TAN = { skin: "#f0b184", nose: "#e08f66" };
const BROWN = { skin: "#d99a6c", nose: "#c47f54" };
const DEEP = { skin: "#a9683f", nose: "#8f5330" };
const GREEN = { iris: "#4a9a5c", irisDark: "#1d4a32" };
const BLUE = { iris: "#4b8fc4", irisDark: "#1c3f66" };
const HAZEL = { iris: "#a8743a", irisDark: "#4a2a12" };
const VIOLET = { iris: "#8a5cd6", irisDark: "#3a1f70" };

function william(hat = "#a8672f", band = "#d8402f") {
  const r = human({ coat: "#1f9a8c", cuff: "#157468", pants: "#39405c", boot: "#7a4427", skin: LIGHT.skin });
  addHead(r, { ...LIGHT, ...GREEN, brow: "#6b3a1f" });
  hairCap(r.skull, "#6b3a1f");
  r.hat = joint(cowboyHat(r.skull, hat, band));
  scarf(r, "#d8402f");
  buttons(r, "#e8b04a", [0.44, 0.58]);
  satchel(r);
  return r;
}

function ada() {
  const r = human({ coat: "#fbf7ee", cuff: "#e3dccb", pants: "#5b4b8a", boot: "#3f3550", skin: BROWN.skin });
  addHead(r, { ...BROWN, ...VIOLET, brow: "#3a2630", lash: 0.014 });
  hairCurls(r.skull, ["#43293a", "#38222f", "#4e3144"], { burnt: "#e0682e" });
  glasses(r.skull, "#e8b04a");
  collar(r, "#7a4fc0");
  labCoat(r);
  buttons(r, "#e8b04a", [0.5, 0.66], 0.17);
  vial(r.armL);
  return r;
}

/** Sheriff Rusty Nails: kumis tebal, bintang di dada. */
function rusty() {
  const r = human({ coat: "#b08a4e", cuff: "#8a6836", pants: "#4d3b30", boot: "#5b3420", skin: TAN.skin, girth: 1.12 });
  addHead(r, { ...TAN, ...BLUE, brow: "#9a4a22", noseSize: 1.35 });
  hairCap(r.skull, "#9a4a22", { fringe: false });
  mustache(r.skull, "#a5522a", { curl: 0.32, s: 0.4 });
  cowboyHat(r.skull, "#4d382b", "#d9a441", { R: 0.92, curl: 0.26 });
  collar(r, "#6b2f25");
  belt(r, "#4a2c1c", "#e8b04a");
  buttons(r, "#4a2c1c", [0.62, 0.76]);
  stick(M(r.body, star(0.095), metal("#f2c14e")), r.torso.at(0.74, 0.62), 0.01);
  return r;
}

/** Miss Ruby Lantern: pemilik saloon, sanggul merah dengan bunga. */
function ruby() {
  const r = human({ coat: "#b3263e", cuff: "#f4d9a6", pants: "#5a1f30", boot: "#3d1a24", skin: LIGHT.skin, skirt: "#8f1c33" });
  const g = addHead(r, { ...LIGHT, ...GREEN, brow: "#a03418", lash: 0.016, lips: "#c2203a" });
  hairCap(r.skull, "#c2471f", { fringe: true, tilt: -0.7 });
  bun(r.skull, "#c2471f", [0, 0.66, -0.12], 0.3);
  for (const s of [-1, 1]) {
    M(r.skull, blob(0.14, [], [0.8, 1.4, 0.9], 5), soft("#c2471f", 0.5), [s * 0.56, -0.16, 0.02]);
    M(r.skull, blob(0.045, [], [1, 1.2, 1], 4), metal("#f2c14e"), [s * 0.63, -0.19, 0.08]);
  }
  const f = G(r.skull, [0.3, 0.46, 0.3], [-0.5, 0.6, 0]);
  for (let i = 0; i < 5; i++) M(f, blob(0.075, [], [1, 1, 0.5], 4), soft("#ffe1ec"), [Math.cos(i * 1.257) * 0.085, Math.sin(i * 1.257) * 0.085, 0]);
  M(f, blob(0.05, [], [1, 1, 0.7], 4), soft("#f2c14e"), [0, 0, 0.03]);
  stick(M(r.skull, blob(0.016, [], [1, 1, 0.5], 3), soft("#4a1f14")), g.at(dir(0.36, -0.42)), 0.002);
  M(r.body, torus(0.16, 0.045, 8, 28), soft("#2c1420"), [0, 0.99, 0.01], [Math.PI / 2, 0, 0]);
  stick(M(r.body, blob(0.05, [], [1, 1.2, 0.6], 4), metal("#f2c14e")), r.torso.at(0.92, 0), 0.03);
  return r;
}

/** Pebble: bocah penyemir sepatu, bertubuh kecil, pipi berbintik. */
function pebble() {
  const r = human({ coat: "#7b8794", cuff: "#e8dcc0", pants: "#6b4a30", boot: "#4a3222", skin: LIGHT.skin });
  const g = addHead(r, { ...LIGHT, ...HAZEL, brow: "#c48a3c" });
  hairCap(r.skull, "#d39a48", { tilt: -0.7 });
  flatCap(r.skull, "#5f6b78");
  for (const s of [-1, 1]) for (const [a, p] of [[0.34, -0.26], [0.45, -0.3], [0.4, -0.2]]) stick(noCast(M(r.skull, blob(0.013, [], [1, 1, 0.4], 2), soft("#c9794a"))), g.at(dir(s * a, p)), 0.002);
  suspenders(r, "#a3402c");
  collar(r, "#e8dcc0");
  stick(M(r.body, rounded(0.14, 0.13, 0.03, 2, 0.012), soft("#c98a3c")), r.torso.at(0.42, 0.5), 0.002);
  r.root.scale.setScalar(0.8);
  return r;
}

/** Clerk Tibbs: birokrat tiga stempel dengan pelindung mata hijau. */
function tibbs() {
  const r = human({ coat: "#3f6ea3", cuff: "#f3ecdc", pants: "#2f3a52", boot: "#2a2430", skin: LIGHT.skin, girth: 0.92 });
  addHead(r, { ...LIGHT, ...BLUE, brow: "#5a4a3c", noseSize: 1.15 });
  hairCurls(r.skull, ["#6b5846", "#5c4a3a"], { bald: true, size: 0.8 });
  clerkVisor(r.skull);
  glasses(r.skull, "#c9ccd2", { r: 0.185, y: 0.02 });
  collar(r, "#f3ecdc");
  bowtie(r, "#b3263e");
  buttons(r, "#f2c14e", [0.42, 0.55, 0.68]);
  const st = G(r.armL, [0, -0.52, 0.12]);
  M(st, cylinder(0.03, 0.03, 0.16, 12), soft("#8a4f2a"), [0, 0.02, 0]);
  M(st, blob(0.05, [], [1, 1, 1], 4), soft("#8a4f2a"), [0, 0.12, 0]);
  M(st, rounded(0.17, 0.06, 0.1, 2, 0.02), soft("#4a2c1c"), [0, -0.08, 0]);
  return r;
}

/** Petugas TPS tua dengan surat suara hangus. */
function petugas() {
  const r = human({ coat: "#7d6a94", cuff: "#e8dcc0", pants: "#4a4456", boot: "#3c3038", skin: TAN.skin });
  addHead(r, { ...TAN, ...BLUE, brow: "#f1ece2", noseSize: 1.3 });
  hairCurls(r.skull, ["#f1ece2", "#e2dacb"], { bald: true, size: 0.9 });
  beard(r.skull, "#f1ece2", 0.25);
  mustache(r.skull, "#fffaf0", { curl: 0.45, s: 0.32 });
  cowboyHat(r.skull, "#5a4d63", "#e8dcc0", { R: 0.76, curl: 0.06, pinch: 0, h: 0.4 });
  buttons(r, "#e8b04a", [0.44, 0.58]);
  const paper = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    roughness: 0.9,
    map: canvasTex(128, 128, (c) => {
      const g = c.createRadialGradient(20, 112, 10, 40, 90, 120);
      g.addColorStop(0, "#1c100a");
      g.addColorStop(0.35, "#6b3a1c");
      g.addColorStop(0.55, "#fff3d6");
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
      c.strokeStyle = "#6a2be0";
      c.lineWidth = 11;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(62, 52);
      c.lineTo(78, 70);
      c.lineTo(108, 30);
      c.stroke();
    }),
  });
  M(r.armL, new T.PlaneGeometry(0.26, 0.3), paper, [0, -0.5, 0.15], [-0.35, 0, 0.1]);
  return r;
}

/** Mandor tambang: helm lampu, janggut hitam, tali bahu. */
function mandor() {
  const r = human({ coat: "#c4472f", cuff: "#9a3322", pants: "#3f4d66", boot: "#4a3222", skin: DEEP.skin, girth: 1.15 });
  addHead(r, { ...DEEP, ...HAZEL, brow: "#241812", noseSize: 1.3 });
  beard(r.skull, "#2c1c14", 0.08);
  mustache(r.skull, "#33211a", { curl: 0.35 });
  minerHelmet(r.skull, "#f0b33c");
  suspenders(r, "#3f4d66");
  belt(r, "#3a2418", "#c9ccd2");
  return r;
}

/** Granny Maize: calon gubernur, topi jerami dan celemek. */
function maize() {
  const r = human({ coat: "#e9b63c", cuff: "#fff3d6", pants: "#7a5a2c", boot: "#6b4426", skin: BROWN.skin, skirt: "#d99a2b", girth: 1.06 });
  addHead(r, { ...BROWN, ...HAZEL, brow: "#e9e2d6", noseSize: 1.15 });
  hairCap(r.skull, "#e9e2d6");
  bun(r.skull, "#e9e2d6", [0, 0.1, -0.66], 0.24);
  cowboyHat(r.skull, "#ecd08a", "#4f9a55", { R: 1, curl: 0.04, pinch: 0, h: 0.36 });
  glasses(r.skull, "#c9ccd2", { r: 0.16, y: -0.01, z: 0.62, dx: 0.2 });
  collar(r, "#fff3d6");
  const ap = [0.3, 0.42, 0.54, 0.66].map((y) => r.torso.at(y, 0));
  for (const q of ap) stick(M(r.body, blob(0.17, [], [1.15, 0.7, 0.18], 5), soft("#5aa05f")), q, q.p.y < 0.5 ? 0.05 : 0.005);
  return r;
}

/** Gubernur Buckley Fatwell: topi tinggi, perut buncit, selempang. */
function fatwell() {
  const r = human({ coat: "#3a2f4f", cuff: "#f3ecdc", pants: "#2a2438", boot: "#1f1a28", skin: LIGHT.skin, girth: 1.4 });
  addHead(r, { ...LIGHT, ...HAZEL, brow: "#5c4a3a", noseSize: 1.4 });
  hairCurls(r.skull, ["#7a6654", "#6b5846"], { bald: true, size: 0.8 });
  mustache(r.skull, "#5c4a3a", { curl: -0.25, s: 0.36 });
  topHat(r.skull, "#2b2238", "#b3263e");
  glasses(r.skull, "#f2c14e", { only: 1, r: 0.19 });
  collar(r, "#f3ecdc");
  bowtie(r, "#b3263e");
  sash(r, "#d9a441", 0.05, "#b3263e");
  return r;
}

/** Cinder Jack: preman bayaran bermata satu. */
function jack() {
  const r = human({ coat: "#33303a", cuff: "#1f1c24", pants: "#2a2730", boot: "#1c1820", skin: TAN.skin });
  const g = addHead(r, { ...TAN, iris: "#b04a2a", irisDark: "#4a1a10", brow: "#1f1816", noseSize: 1.1 });
  hairCap(r.skull, "#1f1816", { fringe: false });
  beard(r.skull, "#2a201c");
  cowboyHat(r.skull, "#26222c", "#7a2a1c", { R: 0.95 });
  const patch = G(r.skull, [0.22, 0.03, 0.555], [0, 0.35, 0]);
  M(patch, blob(0.2, [], [1, 1.15, 0.3], 7), soft("#16121a", 0.4));
  M(r.skull, tube([g.at(dir(0.5, 0.22)), g.at(dir(0, 0.38)), g.at(dir(-0.7, 0.5))].map((q) => q.p.addScaledVector(q.n, 0.012)), 0.014, false, 16, 6), soft("#16121a"));
  scarf(r, "#7a2a1c");
  return r;
}

// ---------------------------------------------------------------- penduduk yang meramaikan peta
/** Penny Press: wartawan Dusty Gazette, pensil di telinga dan buku catatan. */
function penny() {
  const r = human({ coat: "#e0764a", cuff: "#fff3d6", pants: "#3f4d66", boot: "#4a3222", skin: DEEP.skin, skirt: "#3f5a7d", girth: 0.94 });
  addHead(r, { ...DEEP, ...HAZEL, brow: "#2c1c14", lash: 0.014 });
  hairCurls(r.skull, ["#33211a", "#402a20"]);
  flatCap(r.skull, "#8a5a3c");
  collar(r, "#fff3d6");
  bowtie(r, "#1f8a7d");
  M(r.skull, cylinder(0.022, 0.022, 0.34, 8), soft("#f2c14e"), [0.6, 0.12, 0.1], [1.2, 0, 0.2]);
  M(r.armL, rounded(0.24, 0.3, 0.04, 2, 0.015), soft("#fff6df"), [0, -0.5, 0.14], [-0.5, 0, 0.1]);
  return r;
}
/** Safira: pandai besi, celemek kulit dan palu. */
function annie() {
  const r = human({ coat: "#6b7a4a", cuff: LIGHT.skin, pants: "#4d3b30", boot: "#33241c", skin: LIGHT.skin, girth: 1.2 });
  addHead(r, { ...LIGHT, ...GREEN, brow: "#8a3f1f", lash: 0.013 });
  hairCap(r.skull, "#a34a22");
  bun(r.skull, "#a34a22", [0, 0.58, -0.3], 0.24);
  M(r.skull, torus(0.585, 0.05, 8, 40), soft("#d8402f"), [0, 0.2, -0.03], [Math.PI / 2 - 0.35, 0, 0], [1.02, 1, 1.4]);
  for (const y of [0.3, 0.42, 0.54, 0.66]) stick(M(r.body, blob(0.19, [], [1.1, 0.7, 0.18], 5), soft("#8a5632")), r.torso.at(y, 0), 0.01);
  const h = r.hammer = joint(G(r.armR, [0, -0.52, 0.1], [Math.PI / 2, 0, 0]));
  M(h, cylinder(0.03, 0.03, 0.55, 10), soft("#c98f56"), [0, 0.12, 0]);
  M(h, rounded(0.28, 0.16, 0.16, 2, 0.03), metal("#8a8f96", 0.4), [0, 0.4, 0]);
  return r;
}
/** Penny-Pinch Pete: bankir kurus berjas garis. */
function pete() {
  const r = human({ coat: "#4d5a52", cuff: "#f3ecdc", pants: "#33403a", boot: "#1f1a18", skin: LIGHT.skin, girth: 0.88 });
  addHead(r, { ...LIGHT, ...BLUE, brow: "#2c2420", noseSize: 1.4 });
  hairCap(r.skull, "#2c2420", { fringe: false, tilt: -0.9 });
  mustache(r.skull, "#2c2420", { curl: 0.6, s: 0.22 });
  glasses(r.skull, "#f2c14e", { r: 0.15, y: 0, dx: 0.19 });
  collar(r, "#f3ecdc");
  bowtie(r, "#f2c14e");
  buttons(r, "#f2c14e", [0.42, 0.55, 0.68]);
  const ledger = G(r.armL, [0, -.53, .13], [0, 0, -.1]);
  M(ledger, rounded(.31, .38, .09, 2, .014), soft("#823724"));
  M(ledger, rounded(.27, .06, .1, 2, .01), soft("#ffc763"), [0, .09, 0]);
  return r;
}
/** Old Moss: penggali kubur yang ramah, topi lebar layu. */
function moss() {
  const r = human({ coat: "#57635f", cuff: "#3f4946", pants: "#3a3531", boot: "#2c2420", skin: TAN.skin });
  addHead(r, { ...TAN, ...GREEN, brow: "#b7b1a6", noseSize: 1.45 });
  hairCurls(r.skull, ["#b7b1a6", "#a39c90"], { bald: true, size: 0.9 });
  beard(r.skull, "#b7b1a6", 0.12);
  cowboyHat(r.skull, "#4a4a42", "#8a8f6a", { R: 1.05, curl: -0.12, pinch: 0.4 });
  scarf(r, "#8a8f6a");
  return r;
}
/** Button: bocah loper koran yang selalu berlari. */
function button(friend = false) {
  const r = human({ coat: friend ? "#66b7ab" : "#f2c14e", cuff: "#fff3d6", pants: "#39608a", boot: "#7a4427", skin: BROWN.skin });
  addHead(r, { ...BROWN, ...HAZEL, brow: "#3a2318" });
  if (friend) {
    hairCap(r.skull, "#8f4931");
    flatCap(r.skull, "#b54d42");
  } else hairCurls(r.skull, ["#3a2318", "#4a2f20"], { size: 1.05 });
  suspenders(r, "#39608a");
  scarf(r, "#d8402f");
  r.root.scale.setScalar(0.72);
  return r;
}
/** Nugget: pencari emas tua yang setengah gila. */
function nugget() {
  const r = human({ coat: "#b5543a", cuff: "#8a3c28", pants: "#4f6280", boot: "#5b3420", skin: TAN.skin });
  addHead(r, { ...TAN, ...BLUE, brow: "#f1ece2", noseSize: 1.5 });
  beard(r.skull, "#f4efe4", 0.45);
  mustache(r.skull, "#fffaf0", { curl: 0.1, s: 0.34 });
  hairCurls(r.skull, ["#f4efe4"], { bald: true, size: 0.9 });
  cowboyHat(r.skull, "#c9a46a", "#7a5a3c", { R: 0.86, curl: -0.2, pinch: 0.2, h: 0.5 });
  suspenders(r, "#4f6280");
  stick(M(r.body, rounded(0.17, 0.16, 0.03, 2, 0.012), soft("#7d93b5")), r.torso.at(0.42, 0.5), 0.002);
  return r;
}
/** Barley: petani lembah, topi jerami dan rumput di mulut. */
function barley() {
  const r = human({ coat: "#d9543f", cuff: "#b0402e", pants: "#4a6a9a", boot: "#6b4426", skin: LIGHT.skin, girth: 1.1 });
  addHead(r, { ...LIGHT, ...BLUE, brow: "#c98a3c", noseSize: 1.2 });
  hairCap(r.skull, "#d9a04a");
  cowboyHat(r.skull, "#ecd08a", "#b8351f", { R: 1.02, curl: 0.06, pinch: 0.1, h: 0.38 });
  suspenders(r, "#4a6a9a");
  belt(r, "#4a6a9a", "#f2c14e");
  M(r.skull, tube([V(0.08, -0.26, 0.56), V(0.2, -0.24, 0.72), V(0.34, -0.14, 0.82)], 0.011, false, 10, 5), soft("#d9c04a"));
  return r;
}
/** Captain Brine: kapten kapal tua, topi pelaut dan janggut putih. */
function brine() {
  const r = human({ coat: "#274060", cuff: "#1c2f48", pants: "#e8dcc0", boot: "#2a2430", skin: TAN.skin, girth: 1.16 });
  addHead(r, { ...TAN, ...BLUE, brow: "#e9e4d8", noseSize: 1.4 });
  beard(r.skull, "#f1ece2", 0.15);
  hairCurls(r.skull, ["#e9e4d8"], { bald: true, size: 0.85 });
  const cap = G(r.skull, [0, 0.36, -0.04], [-0.1, 0, 0.06]);
  M(cap, blob(0.62, [], [1.04, 0.38, 1], 8), soft("#fff9ec"), [0, 0.13, 0]);
  M(cap, cylinder(0.56, 0.58, 0.16, 36), soft("#1c2f48"), [0, 0, 0]);
  M(cap, blob(0.3, [], [1.25, 0.16, 0.7], 6), soft("#16121a", 0.3), [0, -0.06, 0.5], [0.3, 0, 0]);
  M(cap, star(0.1), metal("#f2c14e"), [0, 0.06, 0.585], [-0.1, 0, 0]);
  buttons(r, "#f2c14e", [0.4, 0.54, 0.68], 0.2);
  buttons(r, "#f2c14e", [0.4, 0.54, 0.68], -0.2);
  return r;
}
/** Coral: nelayan muda berjas hujan kuning. */
function coral() {
  const r = human({ coat: "#f0b93a", cuff: "#d99f28", pants: "#2f5a6b", boot: "#f0b93a", skin: BROWN.skin });
  addHead(r, { ...BROWN, ...GREEN, brow: "#2a1f1c", lash: 0.015 });
  hairCap(r.skull, "#2a1f1c");
  for (const s of [-1, 1]) M(r.skull, blob(0.13, [], [0.8, 2, 0.8], 5), soft("#2a1f1c", 0.5), [s * 0.56, -0.28, 0.02], [0, 0, s * 0.12]);
  cowboyHat(r.skull, "#f0b93a", "#2f5a6b", { R: 0.9, curl: -0.22, pinch: 0, h: 0.36 });
  collar(r, "#d99f28");
  buttons(r, "#2f5a6b", [0.42, 0.56, 0.7]);
  return r;
}
/** Flint: penambang muda, helm lampu. */
function flint() {
  const r = human({ coat: "#5f7a8a", cuff: "#4a606d", pants: "#6b4a30", boot: "#33241c", skin: TAN.skin });
  addHead(r, { ...TAN, ...HAZEL, brow: "#5a3a24" });
  hairCap(r.skull, "#5a3a24", { fringe: false });
  minerHelmet(r.skull, "#d8402f");
  scarf(r, "#f2c14e");
  return r;
}

/** Sol: pelukis pengembara, baret dan celemek berbercak cat. */
function sol() {
  const r = human({ coat: "#f3ecdc", cuff: "#8a5cd6", pants: "#39405c", boot: "#5b3420", skin: DEEP.skin });
  addHead(r, { ...DEEP, ...HAZEL, brow: "#2a1f1c", lash: 0.014 });
  hairCurls(r.skull, ["#2a1f1c", "#3a2a24"], { size: 0.95 });
  M(r.skull, blob(0.5, [], [1.15, 0.34, 1.1], 7), soft("#8a5cd6"), [0.08, 0.52, -0.06], [-0.12, 0, -0.2]);
  scarf(r, "#f2a13c");
  ["#d8402f", "#f2c14e", "#1f9a8c", "#4b8fc4", "#e86a9a"].forEach((c, i) => stick(noCast(M(r.body, blob(0.045, [], [1, 1, 0.3], 3), soft(c))), r.torso.at(0.4 + (i % 3) * 0.13, -0.6 + i * 0.3), 0.004));
  return r;
}
/** Professor Digby: pemburu fosil, helm gabus dan kacamata bulat. */
function digby() {
  const r = human({ coat: "#c9b184", cuff: "#a8916a", pants: "#8a7350", boot: "#5b3420", skin: LIGHT.skin, girth: 1.05 });
  addHead(r, { ...LIGHT, ...GREEN, brow: "#8a8378", noseSize: 1.25 });
  hairCap(r.skull, "#a39c90", { fringe: false });
  mustache(r.skull, "#a39c90", { curl: 0.2, s: 0.3 });
  glasses(r.skull, "#8a5128", { r: 0.18 });
  cowboyHat(r.skull, "#f0e4c4", "#8a5128", { R: 0.8, curl: -0.18, pinch: 0, h: 0.42 });
  satchel(r);
  buttons(r, "#8a5128", [0.42, 0.56, 0.7]);
  return r;
}
/** Ranger Birch: penjaga hutan yang bicara dengan rusa. */
function birch() {
  const r = human({ coat: "#4f7a4a", cuff: "#3a5c38", pants: "#8a6a44", boot: "#4a3222", skin: BROWN.skin, girth: 1.08 });
  addHead(r, { ...BROWN, ...GREEN, brow: "#4a2f20", noseSize: 1.2 });
  hairCap(r.skull, "#4a2f20", { fringe: false });
  beard(r.skull, "#5a3a26", 0.08);
  cowboyHat(r.skull, "#8a6a44", "#3a5c38", { R: 0.95, curl: 0.08, pinch: 0.7 });
  belt(r, "#4a2c1c", "#f2c14e");
  stick(M(r.body, star(0.085), metal("#e8b04a")), r.torso.at(0.74, 0.6), 0.01);
  return r;
}
/** Marina: pengamat paus, topi rajut dan rambut dikepang. */
function marina() {
  const r = human({ coat: "#e8eef0", cuff: "#3f6ea3", pants: "#3f6ea3", boot: "#f2c14e", skin: TAN.skin });
  addHead(r, { ...TAN, ...BLUE, brow: "#8a4a24", lash: 0.015 });
  hairCap(r.skull, "#a85a2a");
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) M(r.skull, blob(0.12 - i * 0.015, [], [0.9, 1.1, 0.9], 4), soft("#a85a2a", 0.5), [s * 0.56, -0.22 - i * 0.17, 0.04]);
  M(r.skull, blob(0.6, [], [1.03, 0.72, 1.02], 8), soft("#3f6ea3"), [0, 0.22, -0.05], [-0.3, 0, 0]);
  M(r.skull, blob(0.14, [], [1, 1, 1], 5), soft("#fff9ec"), [0, 0.66, -0.2]);
  scarf(r, "#3f6ea3");
  for (const y of [0.4, 0.54]) M(r.body, torus(0.445 - (y - 0.4) * 0.28, 0.022, 6, 28), soft("#3f6ea3"), [0, y, 0], [Math.PI / 2, 0, 0], [1, 0.86, 1]);
  return r;
}

export const CAST = {
  william: () => william(),
  /** hadiah mengumpulkan semua surat suara hangus: topi emas */
  juniper:()=>william("#22705c","#ffca57"),plum:()=>william("#713e76","#e8b753"),
  zama: () => {
    const r = william("#ffcb24", "#271b21");
    seal(r.hat!, [0,.18,.54], .155);
    return r;
  },
  goldie: () => william("#f5c93f", "#b3263e"),
  ada, rusty, ruby, pebble, tibbs, petugas, mandor, maize, fatwell, jack,
  sol, digby, birch, marina,
  penny, annie, pete, moss, button, pip: () => button(true), nugget, barley, brine, coral, flint,
};
export type CastId = keyof typeof CAST;

/** Rakit tokoh dan gabungkan mesh-nya. `fine` < 1 = versi ringan untuk peta. */
export function buildCharacter(id: CastId, fine = 1): Rig {
  return detail(fine, () => {
    const rig = CAST[id]();
    bake(rig.root);
    return rig;
  });
}

/** Kotak suara kayu kecil: bukti yang ditemukan saat menggali. */
export function buildBallotBox() {
  const g = new T.Group();
  M(g, rounded(0.62, 0.46, 0.46, 3, 0.06), flat("#b9773f"), [0, 0.23, 0]);
  for (const y of [0.04, 0.43]) M(g, rounded(0.68, 0.09, 0.52, 3, 0.03), flat("#8a5128"), [0, y, 0]);
  M(g, rounded(0.3, 0.02, 0.07, 2, 0.008), flat("#1c100a"), [0, 0.475, 0]);
  M(g, rounded(0.2, 0.22, 0.012, 2, 0.005), soft("#fff6df"), [0.02, 0.56, 0], [0, 0, 0.1]);
  seal(g, [0, .24, .24], .105);
  M(g, tube([V(-0.04, 0.29, 0.25), V(0, 0.35, 0.25), V(0.04, 0.29, 0.25)], 0.012, false, 10, 6), metal("#c9ccd2"));
  return bake(g);
}
