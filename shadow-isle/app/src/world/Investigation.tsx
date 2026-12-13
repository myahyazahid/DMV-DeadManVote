import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Group } from "three";
import { useGame } from "../game/store";
import { Phase } from "../game/types";
import { book, lead, reports, trail, ash } from "./casebook";
import { useWorld, playerPos } from "./store";
import { NPCS } from "./locations";
import { buildCharacter } from "./toon/cast";
import { animate } from "./toon/rig";
import { sfx } from "../audio/sound";
import { pulse } from "./fx";
import { isPlaying } from "../cutscene/store";

const route = [
  [1.8, -4],
  [2.3, 1],
  [2.3, 6],
  [2.3, 12],
  [2.3, 16],
  [1.6, 19],
];
function Tracks() {
  return (
    <group>
      {route.slice(1).map(([x, z], i) => {
        const [a, b] = route[i];
        return (
          <group key={i} position={[(a + x) / 2, 0.068, (z + b) / 2]} rotation={[0, Math.atan2(x - a, z - b), 0]}>
            {[-0.39, 0.39].map((q) => (
              <mesh key={q} position={[q, 0, 0]}>
                <boxGeometry args={[0.06, 0.01, Math.hypot(x - a, z - b)]} />
                <meshBasicMaterial color="#6a342c" />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
}
function Shadow({ npc, finish }: { npc: number; finish: () => void }) {
  const actor = useMemo(() => buildCharacter(NPCS[npc].who, 0.45), [npc]);
  const state = useRef({ z: -3, phase: 0, offset: 0 });
  useFrame(({ clock }, dt) => {
    const w = useWorld.getState(),
      g = useGame.getState(),
      s = state.current;
    if (w.mapOpen || g.panel || w.talk || g.judgeOpen) return;
    const x = 4 + (Math.max(0, -s.z) * npc * 2) / 3;
    const d = Math.hypot(playerPos.x - x, playerPos.z - s.z);
    if (d > 11) {
      w.showToast("Lost the trail. Return to the lineup and try again.");
      return finish();
    }
    if (s.z > 9.6 && d < 6) {
      lead(reports[npc]);
      w.showToast("Bridge sighting logged. Ask about it during questioning.");
      return finish();
    }
    if (Math.floor(s.z) !== Math.floor(s.z + Math.min(0.1, dt) * 1.6)) sfx("tick", d > 8 ? 1.45 : 0.78);
    s.z = Math.min(10, s.z + Math.min(0.1, dt) * 1.6);
    actor.root.position.set(x, 0, s.z);
    actor.root.rotation.y = s.z < 0 ? -Math.atan((npc * 2) / 3) : 0;
    animate(actor, "walk", clock.elapsedTime, dt, s);
  });
  return <primitive object={actor.root} dispose={null} />;
}
export function Investigation() {
  const lens = book((s) => s.lens),
    tail = book((s) => s.tail);
  const location = useWorld((s) => s.location);
  const cs = useGame((s) => s.cs);
  const marker = useRef<Group>(null);
  const finish = () => book.setState({ tail: null });
  useEffect(
    () => () => {
      book.setState({ tail: null });
    },
    [location, cs?.phase],
  );
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const w = useWorld.getState(),
        g = useGame.getState();
      if (e.repeat || w.mapOpen || w.scenic || w.talk || g.panel || g.busy || g.judgeOpen || isPlaying()) return;
      if (e.code === "KeyV") {
        const on = !book.getState().lens;
        book.setState({ lens: on, tail: null });
        pulse("magnify");
        w.showToast(on ? "Detective mode · Look for violet ink. V to leave." : "Lens put away.");
      }
      if (
        book.getState().tail === null &&
        e.code === "KeyT" &&
        book.getState().lens &&
        w.nearby?.id.startsWith("npc-") &&
        g.cs?.phase === Phase.Nights &&
        g.cs.nightsDone > 0
      ) {
        const npc = Number(w.nearby.id.slice(4));
        book.setState({ tail: npc });
        w.showToast("Follow " + NPCS[npc].name + " to the bridge. Stay within 11 metres.");
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  useFrame(({ clock }) => {
    if (!lens) return;
    const w = useWorld.getState(),
      g = useGame.getState();
    if (g.panel || w.mapOpen || w.talk || w.scenic) return;
    if (marker.current) marker.current.position.y = 0.14 + 0.07 * Math.sin(clock.elapsedTime * 3);
    if (location !== "dusty") return;
    const { x, z } = playerPos;
    if (Math.hypot(x - 2.3, z - 6) < 1.8 && !book.getState().notes.leads.includes(trail)) {
      lead(trail);
      w.showToast("Wheel marks. Follow the grooves south past the bench.");
    }
    if (Math.hypot(x - 0.4, z - 20.4) < 2.4 && !book.getState().notes.leads.includes(ash)) {
      const linked = book.getState().notes.leads.includes(trail);
      lead(ash);
      w.showToast(
        linked
          ? "Oil on the axle and the ash. Ask the suspects about the cart."
          : "A burned corner. Trace the wheels back to Town Hall.",
      );
    }
  });
  if (!lens) return null;
  const dusty = location === "dusty",
    valley = location === "valley";
  const marks = dusty
    ? [
        [0.4, 20.4],
        [-31, 4.5],
        [2.3, 6],
      ]
    : valley
      ? [[4, 10]]
      : location === "mine"
        ? [[0, -2]]
        : [[-4, 0]];
  return (
    <>
      {dusty && <Tracks />}
      {(dusty || valley) &&
        Array.from({ length: 18 }, (_, i) => (
          <mesh
            key={i}
            position={[(valley ? 4 : 1.4) + 0.14 * (i % 2), 0.082, (valley ? -3 : 8) + i * 0.7]}
            scale={[0.09, 0.02, 0.17]}
          >
            <sphereGeometry args={[1, 6, 4]} />
            <meshBasicMaterial color="#692e88" />
          </mesh>
        ))}
      <group ref={marker}>
        {marks.map(([x, z]) => (
          <mesh key={x} position={[x, 0, z]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.87, 1, 36]} />
            <meshBasicMaterial color="#c458ff" toneMapped={false} />
          </mesh>
        ))}
      </group>
      {tail !== null && valley && <Shadow key={tail} npc={tail} finish={finish} />}
    </>
  );
}
