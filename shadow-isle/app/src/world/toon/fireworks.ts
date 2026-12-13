import * as T from "three";
import { V, G, random } from "./geo";
/** Wadah untuk semua kembang api satu adegan: titik-titik yang meledak bergantian. */
export function fireworks() {
  const BURSTS = 5;
  const N = 70;
  const geo = new T.BufferGeometry();
  const pos = new Float32Array(BURSTS * N * 3);
  const col = new Float32Array(BURSTS * N * 3);
  const dirs: T.Vector3[] = [];
  const r = random(11);
  const palette = ["#ffcc00", "#ff9944", "#fff1a0", "#f9bd21", "#ff8261"].map((c) => new T.Color(c));
  for (let i = 0; i < BURSTS * N; i++) dirs.push(V(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(2.6 + r() * 1.2));
  geo.setAttribute("position", new T.BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.BufferAttribute(col, 3));
  const points = new T.Points(geo, new T.PointsMaterial({ size: 0.26, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
  points.frustumCulled = false;
  const group = G(new T.Group());
  group.add(points);
  const update = (t: number) => {
    for (let b = 0; b < BURSTS; b++) {
      const u = ((t + b * 0.43) / 2.1) % 1;
      const turn = Math.floor((t + b * 0.43) / 2.1);
      const cx = Math.sin(b * 2.4 + turn * 1.7) * 8;
      const cy = 9 + ((b * 3 + turn * 2) % 5);
      const k = 1 - (1 - u) ** 3;
      const fade = (1 - u) ** 1.4;
      const c = palette[(b + turn) % palette.length];
      for (let i = 0; i < N; i++) {
        const d = dirs[b * N + i];
        const j = (b * N + i) * 3;
        pos.set([cx + d.x * k, cy + d.y * k - u * u * 1.6, -15 + d.z * k], j);
        col.set([c.r * fade, c.g * fade, c.b * fade], j);
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  };
  return { group, update };
}
