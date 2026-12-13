import { useHud } from "../menu/hud";
import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";
import type { P3 } from "./toon/geo";

/** Label nama: sprite dengan tekstur canvas (tanpa font dari internet, tanpa React root tambahan). */
export function Label({ p, text }: { p: P3; text: string }) {
  const { tex, aspect } = useMemo(() => {
    const px = 44;
    const font = `700 ${px}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
    const c = document.createElement("canvas");
    const ctx = c.getContext("2d")!;
    ctx.font = font;
    c.width = Math.ceil(ctx.measureText(text).width) + px * 1.2;
    c.height = Math.ceil(px * 1.6);
    ctx.font = font;
    ctx.fillStyle = "rgba(255,249,236,.95)";
    ctx.beginPath();
    ctx.roundRect(0, 0, c.width, c.height, c.height / 2);
    ctx.fill();
    ctx.fillStyle = "#3a2318";
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillText(text, c.width / 2, c.height / 2 + 2);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    return { tex: t, aspect: c.width / c.height };
  }, [text]);
  useEffect(() => () => tex.dispose(), [tex]);
  const hidden = useHud(s => s.immersive);
  const h = 0.32;
  return (
    <sprite visible={!hidden} position={p} scale={[h * aspect, h, 1]}>
      <spriteMaterial map={tex} depthWrite={false} fog={false} toneMapped={false} />
    </sprite>
  );
}
