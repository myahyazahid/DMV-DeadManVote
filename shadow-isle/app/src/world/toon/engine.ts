import * as T from "three";
import { G, M, V, bake, blob, box, cylinder, flat, glow, lathe, metal, noCast, sphere, torus, tube } from "./geo";
import { signBoard } from "./props";
import { seal } from "./zama";

const PI = Math.PI;

/** Quill Engine: mesin hitung kuningan dengan lima lubang kunci. */
export function engine() {
  const g = new T.Group();
  const body = new T.Group();
  const brass = metal("#d9a441", 0.35);
  M(body, box(2.3, 0.3, 1.3, 0.08), flat("#54321d"), [0, 0.15, 0]);
  M(body, box(2.0, 1.15, 1.0, 0.14), flat("#7a4a2b"), [0, 0.85, 0]);
  M(body, box(1.8, 0.3, 0.1, 0.04), brass, [0, 0.62, 0.5]);
  M(body, lathe([[0, 0], [0.62, 0], [0.6, 0.12], [0.42, 0.46], [0.16, 0.66], [0, 0.68]], { seg: 28 }), brass, [0, 1.42, 0]);
  M(body, blob(0.1, [], [1, 1, 1], 4), metal("#fff0b0"), [0, 2.16, 0]);
  M(body, box(0.9, 0.07, 0.2, 0.03), flat("#1c100a"), [0, 1.43, 0.36]);
  for (const s of [-1, 1]) M(body, torus(0.3, 0.06, 8, 24), brass, [s * 1.06, 0.95, 0], [0, PI / 2, 0]);
  const process = machinery(body, g);
  g.userData.process = process;
  g.add(bake(body));
  const lights: T.Mesh[] = [];
  const keys: T.Object3D[] = [];
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.36;
    lights.push(noCast(M(g, sphere(0.085, 16, 12), glow("#3a2318"), [x, 1.08, 0.52])));
    const k = key();
    k.position.set(x, 0.62, 0.64);
    k.scale.setScalar(0.62);
    k.rotation.y = PI / 2;
    k.visible = false;
    g.add(k);
    keys.push(k);
  }
  g.userData.lit = (n: number) => {
    lights.forEach((l, i) => (l.material = i < n ? glow("#7dffa6") : glow("#3a2318")));
    keys.forEach((k, i) => (k.visible = i < n));
  };
  g.userData.lit(0);
  return g;
}

export function key() {
  const g = new T.Group();
  const m = metal("#ffd257", 0.25);
  M(g, torus(0.17, 0.05, 10, 24), m, [0, 0, 0.3], [0, PI / 2, 0]);
  M(g, cylinder(0.04, 0.04, 0.5, 10), m, [0, 0, -0.08], [PI / 2, 0, 0]);
  for (const z of [-0.2, -0.3]) M(g, box(0.05, 0.14, 0.05, 0.01), m, [0, -0.09, z]);
  return bake(g);
}


// The animation takes only elapsed time and the key count. It never reads a vote.
function machinery(body: T.Group, root: T.Group) {
  const brass = metal("#ffbf44");
  const ink = glow("#ffc65b");
  signBoard(body, "ZAMA FHE", 1.1, [0, .31, .66], { ink: "#ffce15", bg: "#271d23" });
  for (const s of [-1,1]) {
    const x = s * .81;
    M(body, tube([V(x,1.38,0), V(x,2.28,0), V(s*.48,2.28,0), V(s*.34,1.76,0)], .052), brass);
    M(body, cylinder(.15,.15,.71,16), ink, [x,1.82,0]);
    for (const y of [1.47,2.17]) M(body, cylinder(.19,.19,.1,16), brass, [x,y,0]);
    for (let i=0;i<4;i++) M(body,box(.09,.022,.035),flat("#472919"),[x,1.6+i*.13,.15]);
  }
  const slip = G(root);
  M(slip, box(.53,.64,.026), flat("#fff6dc"));
  seal(slip,[0,0,.02],.13);
  for (const y of [-.22,.22]) M(slip, box(.37,.024,.01), flat("#ac703d"), [0,y,.017]);
  bake(slip);
  const sparks = Array.from({length: 8}, (_, i) =>
    noCast(M(root, i%2 ? new T.OctahedronGeometry(.07) : torus(.05,.014,5,8), i%3 ? ink : glow("#fff8ae"))));
  return (seconds: number, keys: number, reduced: boolean) => {
    const t = reduced ? 1.1 : seconds;
    slip.visible = keys === 0 && t < 2.3;
    slip.position.set(0, 3.15 - Math.min(1,t/2.3)**2 * 2.08, .445);
    slip.rotation.z = .28 * Math.max(0,1-t);
    sparks.forEach((spark,i) => {
      const u = (t * .52 + i / sparks.length) % 1;
      const side = i%2 ? 1 : -1;
      spark.visible = keys < 5 && (keys > 0 || t > 1.6 || reduced);
      spark.position.set(side * (.81 + .21*Math.sin(u*7)), 1.4+u*1.47, .21+.09*Math.cos(u*7));
      spark.rotation.z = side * u * 6;
      spark.scale.setScalar(Math.sin(u*PI));
    });
  };
}
