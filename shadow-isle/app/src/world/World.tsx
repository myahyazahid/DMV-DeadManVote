import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Group, NeutralToneMapping, PMREMGenerator, Vector3, type DirectionalLight } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { talkReaction } from "../audio/reactions";
import { Soundtrack } from "../audio/Soundtrack";
import { Arrival, Overlay, Typed } from "../cutscene/Overlay";
import { SETS, type SetDef } from "../cutscene/sets";
import { Stage } from "../cutscene/Stage";
import { isPlaying, useCutscene } from "../cutscene/store";
import { timeline } from "../cutscene/timeline";
import { useGame } from "../game/store";
import { Phase } from "../game/types";
import { BALLOT_TOTAL, Ballots, useBallots } from "./ballots";
import { Npc } from "./Character";
import { Critter, Flock } from "./Critter";
import { Fx } from "./fx";
import { Discover, PLACE_TOTAL, PlaceBanner, usePlaces } from "./discover";
import { Beacon, Minimap } from "./Guide";
import { Journey, JourneyOverlay, Station, TravelFade } from "./Journey";
import { routes } from "./routes";
import { attachKeys } from "./input";
import { LOCATION_DEFS } from "./locations";
import { useLook, useMouseLook } from "./look";
import { Player } from "./Player";
import { Portrait } from "./portrait";
import { LOCATIONS, playerPos, useWorld, type Interactable, type LocationId } from "./store";
import { cloud, skyDome } from "./toon/props";
import { useReady, warmUp } from "./warm";

/** Cahaya lingkungan lembut untuk material kartun, dibuat dari kode (tanpa HDR dari internet). */
function SoftLight({ power }: { power: number }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const pm = new PMREMGenerator(gl);
    const rt = pm.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = rt.texture;
    pm.dispose();
    return () => {
      scene.environment = null;
      rt.dispose();
    };
  }, [gl, scene]);
  useEffect(() => void (scene.environmentIntensity = power), [scene, power]);
  return null;
}

function Sky({ top, bottom, night }: { top: string; bottom: string; night: boolean }) {
  const dome = useMemo(() => skyDome(top, bottom), [top, bottom]);
  const clouds = useMemo(() => {
    const g = new Group();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      cloud(g, [Math.sin(a) * (52 + (i % 3) * 9), 17 + (i % 4) * 5, Math.cos(a) * (52 + (i % 3) * 9)], 2.2 + (i % 3) * 0.7, i + 2);
    }
    return g;
  }, []);
  const ref = useRef<Group>(null);
  const all = useRef<Group>(null);
  useFrame(({ camera }, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.004;
    // langit ikut kamera, jadi ujungnya tidak pernah tercapai
    all.current?.position.set(camera.position.x, 0, camera.position.z);
  });
  return (
    <group ref={all} scale={2.2}>
      <primitive object={dome} renderOrder={-1} />
      <group ref={ref} visible={!night}>
        <primitive object={clouds} dispose={null} />
      </group>
    </group>
  );
}

/** Matahari. Bayangannya mengikuti pemain (peta lebih lebar dari kotak bayangan); saat cutscene diam di tengah. */
const SUN = new Vector3(12, 18, 8);
const RIGHT = new Vector3(0, 1, 0).cross(SUN).normalize();
const UP = SUN.clone().cross(RIGHT).normalize();
const TEXEL = 44 / 2048;
function Sun({ color, power, follow }: { color: string; power: number; follow: boolean }) {
  const ref = useRef<DirectionalLight>(null);
  const at = useMemo(() => new Vector3(), []);
  useFrame(() => {
    const l = ref.current;
    if (!l) return;
    at.set(follow ? playerPos.x : 0, follow ? playerPos.y : 0, follow ? playerPos.z : 0);
    // geser per piksel bayangan, supaya tepinya tidak bergetar saat berjalan
    const a = at.dot(RIGHT);
    const b = at.dot(UP);
    at.addScaledVector(RIGHT, Math.round(a / TEXEL) * TEXEL - a).addScaledVector(UP, Math.round(b / TEXEL) * TEXEL - b);
    l.target.position.copy(at);
    l.target.updateMatrixWorld();
    l.position.copy(at).add(SUN);
  });
  return (
    <directionalLight
      ref={ref}
      position={SUN}
      intensity={power}
      color={color}
      castShadow
      shadow-normalBias={0.04}
      shadow-bias={-0.0004}
      shadow-radius={4}
      shadow-mapSize={[2048, 2048]}
      shadow-camera-left={-22}
      shadow-camera-right={22}
      shadow-camera-top={22}
      shadow-camera-bottom={-22}
    />
  );
}

/** Penghuni satu tempat: tokoh, hewan, dan kawanan di langit. */
function Life({ at, upto }: { at: LocationId; upto: number }) {
  const def = LOCATION_DEFS[at];
  const get = useCallback(() => LOCATION_DEFS[at], [at]);
  return (
    <>
      {def.people.slice(0, upto).map((p) => (
        <Npc key={p.id} p={p} ground={def.land.at} />
      ))}
      {def.pets.slice(0, upto * 2).map((p) => (
        <Critter key={p.id} p={p} def={get} />
      ))}
      {def.flocks.slice(0, upto).map((f, i) => (
        <Flock key={i} f={f} base={Math.max(0, def.land.at(f.x, f.z))} />
      ))}
    </>
  );
}

/**
 * Isi satu lokasi. Selama film pembuka, kotanya sudah dipasang tapi tersembunyi: dirakit sedikit demi sedikit,
 * lalu shader dan bentuknya dikirim ke GPU, supaya pergantian dari film ke game tidak tersendat.
 */
function Town({ at, hidden }: { at: LocationId; hidden: boolean }) {
  const def = LOCATION_DEFS[at];
  const total = Math.max(def.people.length, Math.ceil(def.pets.length / 2), def.flocks.length) + 1;
  const [n, setN] = useState(hidden ? -1 : Infinity);
  const group = useRef<Group>(null);
  const off = useRef(hidden);
  off.current = hidden;
  const { gl, camera, scene } = useThree();
  useEffect(() => {
    if (!hidden) return setN(Infinity);
    if (n <= total) {
      const id = setTimeout(() => setN(n + 1), n < 0 ? 300 : 40);
      return () => clearTimeout(id);
    }
  }, [n, total, hidden]);
  const built = n > total && hidden;
  const staged = useReady((s) => s.stage);
  useEffect(() => {
    if (!built || !staged || !group.current) return;
    let gone = false;
    void warmUp([group.current], gl, camera, scene).finally(() => {
      if (group.current && !gone) group.current.visible = !off.current;
      useReady.setState({ town: true });
    });
    return () => void (gone = true);
  }, [built, staged, gl, camera, scene]);
  return (
    <group ref={group} visible={!hidden}>
      {n >= 0 && (
        <>
          <def.Scene />
          <Station id={at} />
          <Life at={at} upto={n} />
          <Ballots at={at} />
        </>
      )}
    </group>
  );
}

/**
 * Dunia 3D gaya kartun bulat. `onAction` menyambungkan aksi ke kontrak ShadowIsleCase;
 * tanpa itu, `dig` / `talk` / `door` cuma menampilkan toast.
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
  const [dpr, setDpr] = useState(() => Math.max(1, Math.min(window.devicePixelRatio, 1.75)));
  const location = useWorld((s) => s.location);
  const trip = useWorld((s) => s.trip);
  const [ready, setReady] = useState<typeof trip>(null);
  const riding = trip && ready === trip ? trip : null;
  const at = riding?.to ?? location;
  const def = LOCATION_DEFS[at];
  const fade = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const skip = useRef<typeof trip>(null);
  // selama cutscene, langit dan cahaya mengikuti latar shot yang sedang tampil
  const setId = useCutscene((s) => s.active && timeline(s.active.id)[s.active.shot].set);
  const opening = useCutscene((s) => s.active?.id === "opening");
  const night = setId === "dustyNight";
  const env: Omit<SetDef, "base" | "build"> = setId ? SETS[setId] : { sky: def.sky, fog: def.fog, sun: def.sun, sunPower: 2.3, ambient: 0.45 };
  const { setMapOpen, showToast, markDug, startTalk, nextLine } = useWorld.getState();

  const scenic = useWorld((s) => s.scenic);
  const arriving = useWorld((s) => s.arriving);
  const onEscape = useWorld((s) => s.onEscape);
  useEffect(() => {
    attachKeys();
    const onKey = (e: KeyboardEvent) => {
      if (isPlaying()) return;
      const game = useGame.getState();
      if (e.code === "KeyM" && !e.repeat && !game.busy && !game.panel && !game.judgeOpen) {
        setMapOpen(!useWorld.getState().mapOpen);
      }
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
      if (a.kind === "travel" && !useGame.getState().busy) setMapOpen(true);
      else if (a.kind === "do") a.run();
      else if (a.kind === "dig") {
        markDug(a.x, a.y);
        showToast(`Digging square (${a.x},${a.y})`);
      } else if (a.kind === "talk")
        startTalk({ id: i.id, who: a.who, name: a.name, lines: typeof a.lines === "function" ? a.lines(useGame.getState().cs?.phase ?? Phase.None) : a.lines });
      else if (a.kind === "door") showToast(a.name);
    },
    [onAction, setMapOpen, showToast, markDug, startTalk],
  );
  // klik saat kursor dipegang = tombol E
  const click = useCallback(() => {
    const { talk, nearby, scenic } = useWorld.getState();
    if (scenic) useWorld.setState({ scenic: false });
    else if (talk) nextLine();
    else if (nearby) interact(nearby);
  }, [interact, nextLine]);
  useMouseLook(click);

  return (
    <div
      className="world"
      // tombol HUD melepas fokus setelah diklik, supaya Spasi tetap untuk melompat
      onClick={(e) => e.detail > 0 && (document.activeElement?.closest(".world button") as HTMLElement | null)?.blur()}
    >
      <Canvas
        shadows="percentage"
        camera={{ fov: 45, near: 0.1, far: 320, position: [0, 4.4, 14] }}
        dpr={dpr}
        gl={{ toneMapping: NeutralToneMapping }}
      >
        <color attach="background" args={[env.sky[1]]} />
        <fog attach="fog" args={[env.sky[1], env.fog[0], env.fog[1]]} />
        {/* laptop lemah: turunkan resolusi gambar 3D sedikit demi sedikit selama fps di bawah 55 */}
        <PerformanceMonitor bounds={() => [55, Infinity]} onDecline={() => setDpr((d) => Math.max(0.75, d * 0.87))} />
        <SoftLight power={night ? 0.2 : 0.5} />
        <Sky top={env.sky[0]} bottom={env.sky[1]} night={night} />
        <hemisphereLight args={["#fff4e0", "#c99a6a", env.ambient]} />
        <Sun color={env.sun} power={env.sunPower} follow={!setId} />
        <TravelFade {...{ trip, riding, setReady, fade, skip }} />
        {(!setId || opening) && <Town key={at} at={at} hidden={!!setId} />}
        {riding ? <Journey trip={riding} overlay={overlay} /> : setId ? (
          <Stage />
        ) : (
          <>
            <Beacon />
            <Discover at={location} />
            <Fx />
            <Player def={def} onInteract={interact} />
          </>
        )}
      </Canvas>
      <div ref={fade} className="travel-fade" />
      <div className="play-hud" hidden={!!setId || !!trip || scenic}>
        <Hud />
        {hud}
      </div>
      {scenic && !setId && (arriving ? <Arrival /> : <Scenic />)}
      {!setId && !trip && <PlaceBanner />}
      {trip && <JourneyOverlay trip={trip} skip={skip} overlay={overlay} />}
      <Overlay />
      <Soundtrack />
    </div>
  );
}

/** Kotak obrolan dengan penduduk. Teksnya mengetik sambil tokohnya bersuara. */
function TalkBox() {
  const talk = useWorld((s) => s.talk);
  if (!talk) return null;
  const raw = talk.lines[talk.i];
  const voice = !talk.who || raw.startsWith("*") ? undefined
    : talk.i === 0 && talk.reaction ? talk.reaction : talkReaction(talk.who, talk.i, raw);
  const last = talk.i + 1 >= talk.lines.length;
  return (
    <div className="talk" onClick={() => useWorld.getState().nextLine()}>
      <div className="cut-line" aria-live="polite">
        {talk.who && <Portrait who={talk.who} size={76} />}
        <div>
          <strong>{talk.name}</strong>
          <Typed key={`${talk.id}${talk.i}`} text={raw.replace(/^\*/, "")} voice={voice} />
        </div>
        <span className="next">
          <kbd>E</kbd> {last ? "Close" : "Next"}
        </span>
      </div>
    </div>
  );
}

/** Bilah tipis saat menikmati pemandangan. */
function Scenic() {
  const toast = useWorld((s) => s.toast);
  return (
    <div className="scenic">
      {toast && <p>{toast}</p>}
      <span>Press any key to walk on</span>
    </div>
  );
}

function Hud() {
  const location = useWorld((s) => s.location);
  const nearby = useWorld((s) => s.nearby);
  const toast = useWorld((s) => s.toast);
  const mapOpen = useWorld((s) => s.mapOpen);
  const talk = useWorld((s) => s.talk);
  const locked = useLook((s) => s.locked);
  const found = useBallots((s) => s.found.length);
  const places = usePlaces((s) => s.found.length);
  const { travel, setMapOpen } = useWorld.getState();
  return (
    <>
      <div className="hud-top">
        <strong>{LOCATIONS[location].name}</strong>
        <div className="keys">
          <span>
            <kbd>WASD</kbd> walk
          </span>
          <span>
            <kbd>Mouse</kbd> turn
          </span>
          <span>
            <kbd>Space</kbd> jump
          </span>
          <span>
            <kbd>Shift</kbd> run
          </span>
          <span>
            <kbd>E</kbd> or click: use
          </span>
          <span>
            <kbd>M</kbd> map
          </span>
        </div>
        <span>
          Burned ballots found: {found} of {BALLOT_TOTAL}
        </span>
        <span>
          Places discovered: {places} of {PLACE_TOTAL}
        </span>
        <span className="need-keyboard">This game needs a keyboard. Open it on a laptop or PC.</span>
      </div>
      <Minimap />
      {!talk && !mapOpen && (
        <div className={`hud-look${locked ? " on" : ""}`}>{locked ? "Esc frees the cursor" : "Click to look around"}</div>
      )}
      {nearby && !mapOpen && !talk && (
        <div className="hud-prompt">
          <kbd>E</kbd> {nearby.label}
        </div>
      )}
      {toast && !talk && <div className="hud-toast">{toast}</div>}
      <TalkBox />
      {mapOpen && (
        <div className="hud-map" onClick={() => setMapOpen(false)}>
          <div className="map-card" onClick={(e) => e.stopPropagation()}>
            <h2>Map of Shadow Isle</h2>
            {(Object.keys(LOCATIONS) as LocationId[]).map((id) => (
              <button key={id} className={id === location ? "ghost" : ""} onClick={() => travel(id)}>
                {LOCATIONS[id].name}
                <span className="route-name">{id === location ? "You are here" : routes[id].ride}</span>
                <small>{LOCATIONS[id].desc}</small>
              </button>
            ))}
            <p className="handle">Press Esc or M to close</p>
          </div>
        </div>
      )}
    </>
  );
}
