import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Group } from "three";
import { useGame } from "../game/store";
import { Phase } from "../game/types";
import { book, lead, reports, trail, ash, nextTownClue, townClues } from "./casebook";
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
function Tracks({ full }: { full: boolean }) {
  const points = full ? route : [[2.3, 5.3], [2.3, 6.7]];
  return (
    <group>
      {points.slice(1).map(([x, z], i) => {
        const [a, b] = points[i];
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
  const clue = book(s => nextTownClue(s.notes.leads));
  useEffect(() => {
    if (lens) pulse("magnify");
  }, [lens]);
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
        if (!on) w.showToast("Lens put away.");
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
    const [wheels, fire] = townClues;
    const { leads } = book.getState().notes;
    if (!leads.includes(trail) && Math.hypot(x - wheels.x, z - wheels.z) < 1.8) {
      lead(trail);
      w.showToast(leads.includes(ash) ? "Cart trail complete · N to review notes." : "Wheel marks logged · Follow the cart to the fire.");
    }
    if (!leads.includes(ash) && Math.hypot(x - fire.x, z - fire.z) < 2.4) {
      lead(ash);
      w.showToast(leads.includes(trail)
        ? "Oily paper logged · Ask the suspects about the cart."
        : "Oily paper logged · Check the wheel marks near Town Hall.");
    }
  });
  if (!lens) return null;
  const dusty = location === "dusty";
  const following = location === "valley" && tail !== null;
  const cart = dusty && clue?.line === ash;
  const mark = dusty ? clue : following ? { x: 4, z: 10 } : null;
  return (
    <>
      {dusty && (clue?.line === trail || cart) && <Tracks full={cart} />}
      {(cart || following) &&
        Array.from({ length: 18 }, (_, i) => {
          const t = i / 17;
          const x = following ? 4 : 2.3 - Math.max(0, t - .7) * 5;
          return (
            <mesh key={i} position={[x + (i % 2 ? .08 : -.08), .082, following ? -3 + t * 13 : 7 + t * 13]}
              scale={[.09, .02, .17]}>
              <sphereGeometry args={[1, 6, 4]} />
              <meshBasicMaterial color="#692e88" />
            </mesh>
          );
        })}
      {mark && <group ref={marker} position={[mark.x, .14, mark.z]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.87, 1, 36]} />
          <meshBasicMaterial color="#c458ff" toneMapped={false} />
        </mesh>
      </group>}
      {following && <Shadow key={tail} npc={tail} finish={finish} />}
    </>
  );
}
