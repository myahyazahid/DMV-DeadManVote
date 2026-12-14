import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Group, NeutralToneMapping, PMREMGenerator } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { sfx } from "../audio/sound";
import { talkReaction } from "../audio/reactions";
import { Field } from "../audio/Field";
import { Soundtrack } from "../audio/Soundtrack";
import { Arrival, Overlay, Typed } from "../cutscene/Overlay";
import { Presentation } from "../game/PresentationOverlay";
import { Director, PitchStage } from "../pitch/Director";
import { usePitch } from "../pitch/timeline";
import { PITCH, PRESENTATION, backdrop } from "../menu/mode";
import { dusk } from "../menu/scenery";
import { SETS } from "../cutscene/sets";
import { Stage } from "../cutscene/Stage";
import { isPlaying, shotsOf, useCutscene } from "../cutscene/store";
import { timeline } from "../cutscene/timeline";
import { useGame } from "../game/store";
import { HINTS, mineDone, Phase } from "../game/types";
import { ZamaCoins } from "./Keepsakes";
import { Ballots } from "./ballots";
import { Npc } from "./Character";
import { Critter, Flock } from "./Critter";
import { Fx } from "./fx";
import { Discover, PlaceBanner } from "./discover";
import { Beacon, Minimap } from "./Guide";
import { Journey, JourneyOverlay, Station, TravelFade } from "./Journey";
import { Atlas } from "../menu/Atlas";
import { attachKeys } from "./input";
import { LOCATION_DEFS } from "./locations";
import { HudFrame, MenuButton } from "../menu/MenuButton";
import { useHud } from "../menu/hud";
import { useLook, useMouseLook } from "./look";
import { Player } from "./Player";
import { Portrait } from "./portrait";
import { LOCATIONS, useWorld, type Interactable, type LocationId } from "./store";
import { Daylight, palette, period, useLightMode } from "./Daylight";
import { Atmosphere } from "./Atmosphere";
import {restAt,retreat,forecast,Weather,weather} from "./Weather";
import {useDoors,hasRoom} from "./Rooms";
import {checkTrail,award} from "./Keepsakes";
import { TossArc } from "./ActionObjects";
import { Reading } from "./Reading";
import { action, poseFor, startAct, performanceState } from "./actions";
import {CameraMode, isFishing} from "./Leisure";
import {Horse,saddle} from "./Ride";
import {Street} from "./Street";
import { Investigation } from "./Investigation";
import { book,writeNotes,lead,ezra } from "./casebook";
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
          {!hidden && <ZamaCoins at={at} />}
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
  hud, pitchStart,
}: {
  /** return true kalau aksi sudah ditangani (toast bawaan dilewati) */
  onAction?: (i: Interactable) => boolean;
  /** HUD tambahan (status kasus, panel) */
  hud?: React.ReactNode;
  pitchStart?: () => Promise<void>;
}) {
  const filming = usePitch(s => s.film);
  const paused = useGame(s => s.panel === "pause");
  const immersive = useHud(s => s.immersive);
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
  const tour = useCutscene(s => !!(s.active && shotsOf(s.active.id)[s.active.shot].tour));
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
      if (game.panel === "pause") return;
      if (e.code === "KeyM" && !performanceState.current && !e.ctrlKey && !e.altKey && !e.metaKey && !useWorld.getState().scenic && !useWorld.getState().talk && !e.repeat && !game.busy && !game.panel && !game.judgeOpen) {
        setMapOpen(!useWorld.getState().mapOpen);
      }
      if (e.code === "Escape") {
        const w=useWorld.getState();
        if(w.talk && !w.talk.who) useWorld.setState({talk:null});
        game.setJudge(false);
        setMapOpen(false);
        onEscape?.();
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [setMapOpen, onEscape]);

  const execute = useCallback(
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
  const interact = useCallback((i: Interactable) => {
    const active=performanceState.current;
    const w=useWorld.getState();
    if (useGame.getState().panel || useGame.getState().judgeOpen || w.talk || w.trip || w.mapOpen || w.scenic || w.digging) return;
    if (active) {
      if (active.pose!=="cast" || i.id!=="fish" || !isFishing()) return;
      performanceState.current=null;
    }
    const pose = i.id === "fish" && isFishing() ? "reel" : poseFor(i.id);
    if (!pose || (i.id === "seal" && !localStorage.getItem("dmv.fish"))) return execute(i);
    saddle.setState({ mounted: false });
    const hold = pose==="cast" || (i.action.kind === "talk" && !i.action.who);
    startAct(action(i.id, pose, i.x, i.z, () => execute(i), hold));
  }, [execute]);
  // klik saat kursor dipegang = tombol E
  const click = useCallback(() => {
    const { talk, nearby, scenic } = useWorld.getState();
    if (scenic) useWorld.setState({ scenic: false });
    else if (talk) nextLine();
    else if (performanceState.current?.pose==="cast" && isFishing()) {
      const spot=LOCATION_DEFS[useWorld.getState().location].interactables.find(i=>i.id==="fish");
      if (spot) interact(spot);
    } else if (nearby) interact(nearby);
  }, [interact, nextLine]);
  useMouseLook(click);

  return (
    <div
      className="world" data-filming={filming || undefined} data-presentation={PRESENTATION || undefined}
      // tombol HUD melepas fokus setelah diklik, supaya Spasi tetap untuk melompat
      onClick={(e) => e.detail > 0 && (document.activeElement?.closest(".world button") as HTMLElement | null)?.blur()}
    >
      <Canvas
        frameloop={paused ? "demand" : "always"}
        shadows="percentage"
        camera={{ fov: 45, near: 0.1, far: 320, position: [0, 4.4, 14] }}
        dpr={Math.min(dpr,lite?.85:quality==="Medium"?1.2:1.75)}
        gl={{ toneMapping: NeutralToneMapping }}
      >
        {filming ? <PitchStage /> : <>
        {!tour && <>
        <color attach="background" args={[env.sky[1]]} />
        <fog attach="fog" args={[env.sky[1], env.fog[0], env.fog[1]]} />
        </>}
        {/* laptop lemah: turunkan resolusi gambar 3D sedikit demi sedikit selama fps di bawah 55 */}
        <PerformanceMonitor bounds={() => [55, Infinity]} onDecline={() => setDpr((d) => Math.max(0.75, d * 0.87))} />
        {!tour && <>
        <SoftLight power={0.5} />
        <Daylight env={env} time={title ? "sunset" : setId ? setId === "dustyNight" ? "night" : "day" : lightTime} film={!!setId} lite={lite} />
        </>}
        {!setId && !trip && <Atmosphere at={at} def={def} time={time} lite={lite} />}
        <TravelFade {...{ trip, riding, setReady, fade, skip }} />
        {!tour && (!setId || opening) && <Town key={at} at={at} hidden={!!setId} />}
        {riding ? <Journey trip={riding} overlay={overlay} /> : setId ? (
          <Stage />
        ) : (
          <>
            {!immersive && <Beacon />}
            <Discover at={location} />
            <Fx />
            <TossArc/>
            <Player def={def} onInteract={interact} />
            <Field at={location} night={time==="night"}/>
            <CameraMode/>
            <Horse def={def}/>
            <Investigation/>
            <Weather morning={lightTime==="morning"} lite={lite}/>
            <Street night={time==="night"}/>
            <Moments />
            <BallotDog key={location} at={location} def={def} />
          </>
        )}
        </>}
      </Canvas>
      <div ref={fade} className="travel-fade" />
      <div className="play-hud" hidden={filming || !!setId || !!trip || scenic}>
        <HudFrame>
          {!setId && !trip && !scenic && <MenuButton time={lightTime}/>}
          <Hud />
          {hud}
          {!setId && !trip && !scenic && <PlaceBanner />}
        </HudFrame>
      </div>
      {scenic && !setId && (arriving ? <Arrival /> : !PRESENTATION && <Scenic />)}
      {trip && <JourneyOverlay trip={trip} skip={skip} overlay={overlay} />}
      <Overlay />
      {PRESENTATION && !filming && <Presentation />}
      {PITCH && <Director start={pitchStart!} />}
      <Soundtrack />
    </div>
  );
}

/** Kotak obrolan dengan penduduk. Teksnya mengetik sambil tokohnya bersuara. */
function TalkBox() {
  const talk = useWorld((s) => s.talk);
  useEffect(()=>{
    if(!talk?.who || (talk.playerOpens && !talk.i) || !book.getState().key) return;
    const talks=book.getState().notes.talks??{};
    const line=talk.lines[talk.i];
    const past=talks[talk.who]??[];
    if(line && !past.includes(line))writeNotes({talks:{...talks,[talk.who]:[...past,line].slice(-12)}});
  },[talk]);
  if (!talk) return null;
  if (["notices","gazette","pier-end","telescope","scope-coyote","wreck-name"].includes(talk.id))
    return <Reading key={talk.id} talk={talk} onPage={()=>sfx("page")}/>;
  const raw = talk.lines[talk.i];
  const player = talk.playerOpens && talk.i === 0;
  const who = player ? "william" : talk.who;
  const speaker = raw.startsWith("*") && who ? "narrator" : who ?? (talk.id === "call-out" ? "narrator" : undefined);
  const voice = player || !talk.who || raw.startsWith("*") ? undefined
    : talk.i === 0 && talk.reaction ? talk.reaction : talkReaction(talk.who, talk.i - Number(!!talk.playerOpens), raw);
  const last = talk.i + 1 >= talk.lines.length;
  return (
    <div className="talk" onClick={() => useWorld.getState().nextLine()}>
      <div className="cut-line" aria-live="polite">
        {who && <Portrait who={who} size={76} />}
        <div>
          <strong>{player ? "William" : talk.name}</strong>
          <Typed key={`${talk.id}${talk.i}${raw}`} speaker={speaker} text={raw.replace(/^\*/, "")} voice={voice} />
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
  const focused = useLook(s => s.focused);
  const location = useWorld((s) => s.location);
  const nearby = useWorld((s) => s.nearby);
  const actionStatus = useGame(s => {
    const a = nearby?.action;
    const cs = s.cs;
    if (nearby && cs) {
      if (nearby.id.startsWith("npc-") && a?.kind === "talk") {
        if (cs.phase !== Phase.Nights) return "E · Talk to " + a.name;
        const last = s.known.clues.filter(c => "npc-" + c.npc === nearby.id).at(-1);
        const status = last ? `✓ Interviewed on night ${last.night} · ` : "";
        if (cs.interrogations >= cs.nightsDone) return status + "Visit Dr. Ada’s lab";
        return status + `E · Question ${a.name}${last ? " again" : ""}`;
      }
      if (nearby.id === "townhall") {
        if (cs.phase < Phase.Finale) return "🔒 Voting opens after the investigation";
        if (cs.phase >= Phase.Voted) return cs.electionRecorded ? "E · View election results" : "E · Record election result";
        return "E · Vote at Town Hall";
      }
      if (nearby.id === "saloon") {
        if (cs.phase < Phase.Finale) return "🔒 Optional offer on election day";
        return cs.phase === Phase.Finale && !cs.bribeTaken && !s.known.bribeDeclined
          ? "E · Optional Saloon offer" : "Saloon offer closed";
      }
      if (nearby.id === "sheriff" && cs.phase > Phase.Digging) return "✓ Duel finished · E to talk to Rusty";
    }
    if (a?.kind !== "dig" || !s.cs) return null;
    if (s.cs.phase !== Phase.Digging) return "Dig site closed";
    if (mineDone(s.cs, s.evidence)) return "M · Travel to Dusty Hollow";
    const hint = s.known.cells[`${a.x},${a.y}`];
    if (hint === 3) return "✓ Evidence collected · Try another brown tile";
    return hint === undefined ? null : `Already dug · ${HINTS[hint]} · N for clues`;
  });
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
  const { setMapOpen } = useWorld.getState();
  return (
    <>
      <button className="compass chrome" aria-label="Open world map (M)" title="World map (M)" onClick={() => setMapOpen(true)}>
        <Minimap />
        <b>N</b>
        <span>{LOCATIONS[location].name}</span>
      </button>
      {nearby && !mapOpen && !talk && !(nearby.id === "dog" && hideDogHint) && (
        <div className="hud-prompt" data-focused={focused} key={nearby.id}>
          {actionStatus ?? <><kbd>E</kbd> {nearby.label}</>} {hasRoom(nearby.id)&&<><kbd>I</kbd> Inside</>}
        </div>
      )}
      {toast && !talk && <div key={toast} className="hud-toast" role="status">{toast}</div>}
      <TalkBox />
      {mapOpen && <Atlas/>}
    </>
  );
}
