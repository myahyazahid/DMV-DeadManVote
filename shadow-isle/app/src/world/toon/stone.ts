import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";
import { random } from "./geo";

// Tiap sudut punya retakan dan kemiringan sendiri. Punggung batu tetap menyambung
// dari kaki ke puncak, dengan bidang lebar dan tepian yang sedikit lunak.
export function stone(seed: number, cliff = false) {
  const rand = random(1 + Math.abs(Math.round(seed * 1031)));
  const n = cliff ? 13 : 8;
  const layers = cliff
    ? [[-.32, 1.05], [.08, 1], [.29, .85], [.74, .74], [.94, .69], [1, .51]]
    : [[-.28, .88], [.18, 1], [.74, .78], [1, .44]];
  const vertices: number[] = [], indices: number[] = [];
  const lean = rand() * .32 - .16, tilt = rand() * .24 - .12;
  for (let i = 0; i < n; i++) {
    const a = (i + rand() * .42) * Math.PI * 2 / n;
    const x = Math.cos(a), z = Math.sin(a);
    const radius = .82 + rand() * .34;
    const slope = tilt * x + (rand() - .5) * .1;
    layers.forEach(([y, width], j) => {
      const r = width * radius * (.94 + rand() * .12);
      const h = y + y * slope + (j === 2 ? (rand() - .5) * .24 : 0);
      vertices.push(x * r + y * lean, h, z * r);
      if (!j) return;
      const p = i * layers.length + j, q = ((i + 1) % n) * layers.length + j;
      indices.push(p - 1, p, q, p - 1, q, q - 1);
    });
  }
  const top = vertices.length / 3;
  vertices.push(lean, 1.03, 0);
  for (let i = 0; i < n; i++) indices.push(top, ((i + 1) % n + 1) * layers.length - 1, (i + 1) * layers.length - 1);
  const grid = new BufferGeometry();
  grid.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  grid.setIndex(indices);
  grid.computeVertexNormals();
  const geo = grid.toNonIndexed();
  geo.computeVertexNormals();
  const normal = new Vector3(), smooth = new Vector3();
  indices.forEach((index, i) => {
    smooth.fromBufferAttribute(grid.attributes.normal, index);
    normal.fromBufferAttribute(geo.attributes.normal, i).lerp(smooth, .42).normalize();
    geo.attributes.normal.setXYZ(i, normal.x, normal.y, normal.z);
  });
  return geo;
}
