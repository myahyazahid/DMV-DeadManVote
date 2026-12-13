import { useEffect, useState } from "react";
import { AmbientLight, DirectionalLight, NeutralToneMapping, PerspectiveCamera, PMREMGenerator, Scene, WebGLRenderer } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buildCharacter, type CastId } from "./toon/cast";
import { animate } from "./toon/rig";

const done = new Map<CastId, string>();
const wanted = new Set<CastId>();
let queue: Promise<void> = Promise.resolve();

/** Foto wajah tokoh, dirender sekali dari model 3D yang sama lalu disimpan sebagai gambar. */
function shoot(ids: CastId[]) {
  const gl = new WebGLRenderer({ alpha: true, antialias: true });
  gl.setSize(192, 192);
  gl.toneMapping = NeutralToneMapping;
  const scene = new Scene();
  const pm = new PMREMGenerator(gl);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const sun = new DirectionalLight("#fff1dc", 2.3);
  sun.position.set(2, 3, 4);
  scene.add(sun, new AmbientLight("#ffe9cf", 0.25));
  const cam = new PerspectiveCamera(24, 1, 0.1, 20);
  for (const id of ids) {
    const rig = buildCharacter(id);
    const k = rig.root.scale.y;
    animate(rig, "idle", 1, 1, { phase: 0, offset: 0 });
    rig.root.rotation.y = -0.12;
    scene.add(rig.root);
    cam.position.set(0, 1.72 * k, 5.4 * k);
    cam.lookAt(0, 1.6 * k, 0);
    gl.render(scene, cam);
    done.set(id, gl.domElement.toDataURL("image/png"));
    scene.remove(rig.root);
  }
  pm.dispose();
  gl.dispose();
  gl.forceContextLoss();
}

export function Portrait({ who, size = 72 }: { who: CastId; size?: number }) {
  const [src, setSrc] = useState(done.get(who));
  useEffect(() => {
    let alive = true;
    if (done.has(who)) setSrc(done.get(who));
    else {
      wanted.add(who);
      queue = queue
        .then(() => new Promise<void>((r) => setTimeout(r)))
        .then(() => {
          // satu renderer untuk semua potret yang sedang diminta
          const ids = [...wanted].filter((id) => !done.has(id));
          wanted.clear();
          if (ids.length) shoot(ids);
          if (alive) setSrc(done.get(who));
        })
        .catch(() => undefined); // tanpa potret pun panel tetap bisa dipakai
    }
    return () => void (alive = false);
  }, [who]);
  return (
    <span className="portrait" style={{ width: size, height: size }}>
      {src && <img src={src} alt="" width={size} height={size} />}
    </span>
  );
}
