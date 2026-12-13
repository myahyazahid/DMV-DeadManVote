// Pemanasan GPU selama layar judul: shader dirakit dan bentuk dikirim lebih dulu, supaya film dan game tidak tersendat.
import type { Camera, Mesh, Object3D, Scene, WebGLRenderer } from "three";
import { create } from "zustand";

/** Tombol Play baru menyala setelah panggung film dan kotanya siap. */
export const useReady = create<{ stage: boolean; town: boolean }>(() => ({ stage: false, town: false }));

/** Gambar `groups` satu bingkai jauh di bawah tanah, lalu kembalikan seperti semula. */
export async function warmUp(groups: Object3D[], gl: WebGLRenderer, camera: Camera, scene: Scene) {
  const before = groups.map((g) => ({ g, visible: g.visible, y: g.position.y }));
  const culled: Object3D[] = [];
  const show = () => groups.forEach((g) => (g.visible = true));
  const restore = () => before.forEach((b) => ((b.g.visible = b.visible), (b.g.position.y = b.y)));
  show();
  const compiled = groups.map((g) => gl.compileAsync(g, camera, scene));
  restore();
  await Promise.all(compiled);
  for (const g of groups) g.traverse((o) => void (o.frustumCulled && (o as Mesh).isMesh && (culled.push(o), (o.frustumCulled = false))));
  groups.forEach((g) => (g.position.y = -500));
  show();
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  culled.forEach((o) => (o.frustumCulled = true));
  restore();
}
