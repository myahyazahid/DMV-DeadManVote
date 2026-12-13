import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Group, NeutralToneMapping, PMREMGenerator } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { talkReaction } from "../audio/reactions";
import { Field } from "../audio/Field";
import { Soundtrack } from "../audio/Soundtrack";
import { Arrival, Overlay, Typed } from "../cutscene/Overlay";
import { backdrop } from "../menu/mode";
import { dusk } from "../menu/scenery";
import { SETS } from "../cutscene/sets";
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
import { LOCATIONS, useWorld, type Interactable, type LocationId } from "./store";
import { Daylight, LightSwitch, palette, period, useLightMode } from "./Daylight";
import { Atmosphere } from "./Atmosphere";
import {restAt,retreat,forecast,Weather,weather} from "./Weather";
import {useDoors,hasRoom} from "./Rooms";
import {checkTrail,award} from "./Keepsakes";
import {CameraMode} from "./Leisure";
import {Horse,saddle} from "./Ride";
import {Street} from "./Street";
import { Investigation } from "./Investigation";
import { lead,ezra } from "./casebook";
import { Moments } from "./Moments";
import { personal } from "./stories";
import { conversation } from "./conversation";
import { BallotDog } from "./BallotDog";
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
    if (!built || !staged || !group.current || useReady.getState().town) return;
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
  useDoors();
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
  const title = useCutscene(s => s.active?.id === "opening" && s.active.shot === 0);
  const view = useGame(s => backdrop(s.cs?.phase));
  const time = useGame(s => period(s.cs));
  const override=retreat(s=>s.time);
  const lightTime=override??time;
  const nights = useGame(s => s.cs?.nightsDone ?? 0);
  const lite = useLightMode(s => s.lite);
  const quality=useLightMode(s=>s.quality);
  useEffect(()=>setDpr(Math.max(1,Math.min(devicePixelRatio,1.75))),[quality]);
  const sky=weather(s=>s.sky);
  const env = useMemo(() => title ? dusk[view] : setId ? SETS[setId] : forecast(palette(at, def, lightTime, nights),sky), [at, def, lightTime, nights, setId,sky, title, view]);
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
      if(useGame.getState().panel||useGame.getState().judgeOpen)return;
      saddle.setState({mounted:false});
      if (onAction?.(i)) return;
      if(i.id==="seal"&&localStorage.getItem("dmv.fish")){
        localStorage.removeItem("dmv.fish");award("Admiral’s supper");showToast("Admiral eats the silverfin, then salutes.");return
      }
      const result=useGame.getState().cs;
      if(i.id==="pier-end"&&result?.electionRecorded){
        useWorld.getState().showToast(result.maizeVotes>result.fatwellVotes?"New planks beyond the fence. Granny’s crews start again at dawn.":"The committee approved a new sign. The pier can wait.");
        return;
      }
      if(i.id==="grave-0")lead(ezra);
      if((i.id==="brine"&&result&&result.phase>Phase.None&&result.phase<Phase.Voted)||i.id==="moss"||(i.id==="clerk"&&(!result||result.phase<Phase.Voted))){
        lead(i.id==="brine"?"Brine saw a boat leave without lights.":i.id==="moss"?"Moss says the cemetery voted for Fatwell.":"The clerk kept one surviving ballot.");
      }
      const a = i.action;
      if (a.kind === "travel" && !useGame.getState().busy) setMapOpen(true);
      else if (a.kind === "do") a.run();
      else if (a.kind === "dig") {
        markDug(a.x, a.y);
        showToast(`Digging square (${a.x},${a.y})`);
      } else if (a.kind === "talk") {
        const lines = typeof a.lines === "function" ? a.lines(useGame.getState().cs?.phase ?? Phase.None) : a.lines;
        startTalk({ id: i.id, who: a.who, name: a.name, choices: personal(i.id,useGame.getState().cs?.phase??Phase.None), lines: conversation(i.id, useWorld.getState().location, lines) });
      } else if (a.kind === "door") showToast(a.name);
      if(i.id==="rest-bench"||i.id==="pier-fire")restAt("sunset");
      checkTrail(i.id);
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
        dpr={Math.min(dpr,lite?.85:quality==="Medium"?1.2:1.75)}
        gl={{ toneMapping: NeutralToneMapping }}
      >
        <color attach="background" args={[env.sky[1]]} />
        <fog attach="fog" args={[env.sky[1], env.fog[0], env.fog[1]]} />
        {/* laptop lemah: turunkan resolusi gambar 3D sedikit demi sedikit selama fps di bawah 55 */}
        <PerformanceMonitor bounds={() => [55, Infinity]} onDecline={() => setDpr((d) => Math.max(0.75, d * 0.87))} />
        <SoftLight power={0.5} />
        <Daylight env={env} time={title ? "sunset" : setId ? setId === "dustyNight" ? "night" : "day" : lightTime} film={!!setId} lite={lite} />
        {!setId && !trip && <Atmosphere at={at} def={def} time={time} lite={lite} />}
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
            <Field at={location} night={time==="night"}/>
            <CameraMode/>
            <Horse/>
            <Investigation/>
            <Weather morning={lightTime==="morning"} lite={lite}/>
            <Street night={time==="night"}/>
            <Moments />
            <BallotDog key={location} at={location} def={def} />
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
          <Typed key={`${talk.id}${talk.i}${raw}`} text={raw.replace(/^\*/, "")} voice={voice} />
        </div>
        {last && talk.choices && <div className="answers">{talk.choices.map((a,i)=><button key={a.label} onClick={e=>{e.stopPropagation();useWorld.getState().answer(i)}}>{i+1} · {a.label}</button>)}</div>}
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
  const [hideDogHint, setHideDogHint] = useState(false);
  useEffect(() => {
    setHideDogHint(false);
    if (nearby?.id !== "dog") return;
    const id = setTimeout(() => setHideDogHint(true), 4200);
    return () => clearTimeout(id);
  }, [nearby]);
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
        <div className={`hud-look${locked ? " on" : ""}`}>{locked ? "Q opens menu | Esc frees the cursor" : "Click to look around | Q for menu"}</div>
      )}
      {nearby && !mapOpen && !talk && !(nearby.id === "dog" && hideDogHint) && (
        <div className="hud-prompt">
          <kbd>E</kbd> {nearby.label} {hasRoom(nearby.id)&&<><kbd>I</kbd> Inside</>}
        </div>
      )}
      {toast && !talk && <div key={toast} className="hud-toast" role="status">{toast}</div>}
      <TalkBox />
      {mapOpen && (
        <div className="hud-map" onClick={() => setMapOpen(false)}>
          <div className="map-card" onClick={(e) => e.stopPropagation()}>
            <h2>Map of Shadow Isle</h2>
            <small>H · Call, mount or dismount Clover. B · Feed on foot.</small>
            <small>G · Street events. I · Interiors. N · Journal and collection.</small>
            <small>P · Photo mode / back. O · Save photo during orbit.</small>
            <svg viewBox="0 0 340 104" width="100%" height="104" role="img" aria-label="Routes from the pier through Dusty Hollow to the mine and valley">
              <path fill="#eaca92" stroke="#926032" strokeWidth="2" d="M8 76Q25 22 64 29T131 17Q169 0 191 22T294 12L331 36Q301 88 273 84T219 97L130 82Q76 110 8 76Z"/>
              <path stroke="#923b29" strokeWidth="2" strokeDasharray="5 3" fill="none" d="M40 72Q81 32 149 50T265 32M149 50Q197 37 256 76"/>
              {(["pier","dusty","mine","valley"] as const).map((id,i)=><g key={id} transform={"translate("+[40,149,265,256][i]+" "+[72,50,32,76][i]+")"}><circle r={location===id?7:4} fill={location===id?"#b53117":"#543626"}/><text y="-10" fontSize="13" textAnchor="middle" fontFamily="Georgia">{["Pier","Dusty Hollow","Ruby Mine","Willow Valley"][i]}</text></g>)}
            </svg>
            {(Object.keys(LOCATIONS) as LocationId[]).map((id) => (
              <button key={id} className={id === location ? "ghost" : ""} onClick={() => travel(id)}>
                {LOCATIONS[id].name}
                <span className="route-name">{id === location ? "You are here" : routes[id].ride}</span>
                <small>{LOCATIONS[id].desc}</small>
              </button>
            ))}
            <LightSwitch />
            <p className="handle">Press Esc or M to close</p>
          </div>
        </div>
      )}
    </>
  );
}
