import { Canvas } from "@react-three/fiber";
import { useCallback, useEffect } from "react";
import { attachKeys } from "./input";
import { LOCATION_DEFS } from "./locations";
import { Player } from "./Player";
import { LOCATIONS, useWorld, type Interactable, type LocationId } from "./store";

/**
 * Kerangka dunia 3D (THP05). Aksi `dig` / `talk` / `door` sekarang cuma toast;
 * di THP06 `onAction` disambung ke kontrak ShadowIsleCase.
 */
export default function World({
  onAction,
  hud,
}: {
  /** return true kalau aksi sudah ditangani (toast bawaan dilewati) */
  onAction?: (i: Interactable) => boolean;
  /** HUD tambahan (status kasus, panel) */
  hud?: React.ReactNode;
}) {
  const location = useWorld((s) => s.location);
  const def = LOCATION_DEFS[location];
  const { setMapOpen, showToast, markDug } = useWorld.getState();

  const onEscape = useWorld((s) => s.onEscape);
  useEffect(() => {
    attachKeys();
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "KeyM") setMapOpen(!useWorld.getState().mapOpen);
      if (e.code === "Escape") {
        setMapOpen(false);
        onEscape?.();
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [setMapOpen, onEscape]);

  const interact = useCallback(
    (i: Interactable) => {
      if (onAction?.(i)) return;
      const a = i.action;
      if (a.kind === "travel") setMapOpen(true);
      else if (a.kind === "dig") {
        markDug(a.x, a.y);
        showToast(`Menggali petak (${a.x},${a.y})… (tx dig disambung di THP06)`);
      } else if (a.kind === "talk") showToast(`${a.npc}: "${a.line}"`);
      else if (a.kind === "door") showToast(a.name);
    },
    [onAction, setMapOpen, showToast, markDug],
  );

  return (
    <div className="world">
      <Canvas shadows camera={{ fov: 50, near: 0.1, far: 200, position: [0, 5.5, 14] }} dpr={[1, 2]}>
        <color attach="background" args={[def.sky]} />
        <fog attach="fog" args={[def.sky, def.fog[0], def.fog[1]]} />
        <hemisphereLight args={["#fff4e0", "#5a3d26", 0.7]} />
        <directionalLight
          position={[12, 18, 8]}
          intensity={1.6}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-22}
          shadow-camera-right={22}
          shadow-camera-top={22}
          shadow-camera-bottom={-22}
        />
        <def.Scene key={location} />
        <Player def={def} onInteract={interact} />
      </Canvas>
      <Hud />
      {hud}
    </div>
  );
}

function Hud() {
  const location = useWorld((s) => s.location);
  const nearby = useWorld((s) => s.nearby);
  const toast = useWorld((s) => s.toast);
  const mapOpen = useWorld((s) => s.mapOpen);
  const { travel, setMapOpen } = useWorld.getState();
  return (
    <>
      <div className="hud-top">
        <strong>{LOCATIONS[location].name}</strong>
        <span>WASD jalan · Shift lari · E interaksi · M peta · drag mouse putar kamera</span>
      </div>
      {nearby && !mapOpen && (
        <div className="hud-prompt">
          <kbd>E</kbd> {nearby.label}
        </div>
      )}
      {toast && <div className="hud-toast">{toast}</div>}
      {mapOpen && (
        <div className="hud-map" onClick={() => setMapOpen(false)}>
          <div className="map-card" onClick={(e) => e.stopPropagation()}>
            <h2>Peta Shadow Isle</h2>
            {(Object.keys(LOCATIONS) as LocationId[]).map((id) => (
              <button key={id} className={id === location ? "ghost" : ""} onClick={() => travel(id)}>
                {LOCATIONS[id].name}
                <small>{LOCATIONS[id].desc}</small>
              </button>
            ))}
            <p className="handle">Esc / M untuk tutup</p>
          </div>
        </div>
      )}
    </>
  );
}
