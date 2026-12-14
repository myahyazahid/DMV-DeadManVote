// Pengarah suara: menentukan musik, suasana, dan efek dari keadaan game. Tidak menggambar apa pun.
import { usePitch } from "../pitch/timeline";
import { backdrop } from "../menu/mode";
import { useEffect } from "react";
import { shotsOf, useCutscene } from "../cutscene/store";
import { soundAt } from "../cutscene/timeline";
import { book } from "../world/casebook";
import { Phase } from "../game/types";
import { tone } from "./sound";
import { period } from "../world/Daylight";
import { useGame } from "../game/store";
import { useWorld, type LocationId } from "../world/store";
import { errorTone, hintTone, preloadSfx, setAmbience, setMusic, sfx, sfxLoop, type Ambience, type Music } from "./sound";

const PLACE: Record<LocationId, { music: Music | null; amb: Ambience }> = {
  dusty: { music: "music-town", amb: "amb-wind" },
  mine: { music: null, amb: "amb-cave" },
  valley: { music: "music-town", amb: "amb-crickets" },
  pier: { music: "music-theme", amb: "amb-waves" },
};

export function Soundtrack() {
  const film = usePitch(s=>s.film ? s.clip : null);
  const location = useWorld((s) => s.trip?.to ?? s.location);
  const id = useCutscene((s) => s.active?.id);
  const shot = useCutscene((s) => s.active?.shot ?? 0);
  const night = useGame((s) => period(s.cs) === "night");
  const tense = useGame((s) => s.panel === "duel" || s.panel === "bribe");

  const view = useGame(s => backdrop(s.cs?.phase));
  const election = useGame((s) => s.cs?.phase === Phase.Finale);
  const search = book((s) => s.lens);
  const granny = useWorld((s) => s.talk?.id === "maize");
  useEffect(() => {
    const play = (notes: number[], beat: number) => notes.forEach((n, i) => tone(n, i * beat, beat * 1.45, 0.048, "sine"));
    if (id) return;
    const offDog = useWorld.subscribe((s, p) => {
      if (s.nearby?.id === "dog" && p.nearby?.id !== "dog") play([392, 494, 587, 494, 659], 0.132);
    });
    const offClue = book.subscribe((s, p) => {
      if (s.key === p.key && s.notes.leads.length > p.notes.leads.length) play([330, 392, 466, 415], 0.25);
    });
    const notes = granny
      ? [262, 330, 392, 494, 440, 392, 330, 294]
      : search || night
        ? [147, 220, 233, 196, 165, 147]
        : election
          ? [196, 294, 392, 370, 294]
          : location === "mine"
            ? [131, 196, 262, 311, 294, 196]
            : location === "valley"
              ? [294, 370, 440, 494, 440, 370, 330, 294]
              : null;
    let timer:ReturnType<typeof setInterval>|undefined;
    if (notes) {
      const loop = () => play(notes, granny ? 0.54 : 0.39);
      loop();
      timer = setInterval(loop, granny ? 7200 : 11500);
    }
    return () => {
      offDog();
      offClue();
      clearInterval(timer);
    };
  }, [location, id, search, night, election, granny]);
  // musik + suasana: cutscene > panel tegang > lokasi
  useEffect(() => {
    if (film) {
      setMusic(film==="sunset" || film==="arrival" ? "music-theme" :
        film==="offer" || film==="standoff" ? "music-duel" : null);
      setAmbience(film==="earth" ? "amb-cave" : film==="leak" || film==="offer" ? "amb-crickets" : "amb-wind");
      return;
    }
    const theme: Music | null = tense
      ? "music-duel"
      : granny || search || night || location === "valley"
        ? null
        : election
          ? "music-chase"
          : PLACE[location].music;
    const s = id
      ? soundAt(id, shot)
      : {
          music: theme,
          amb:
            night && (location === "dusty" || location === "valley")
              ? ("amb-crickets" as const)
              : !night && location === "valley"
                ? ("amb-wind" as const)
                : PLACE[location].amb,
          rate: 1,
        };
    setMusic(s.music, s.rate);
    setAmbience(id === "opening" && shot === 0 && view !== "pier" ? view === "town" ? "amb-wind" : null : s.amb);
  }, [film, id, shot, tense, location, night, granny, search, election, view]);

  // efek milik satu shot
  useEffect(() => {
    if (!id) return;
    const { sfx: list = [], loop } = shotsOf(id)[shot];
    const timers = list.map(([name, at]) => setTimeout(() => sfx(name), at * 1000));
    const stop = loop && sfxLoop(loop);
    return () => {
      timers.forEach(clearTimeout);
      stop?.();
    };
  }, [id, shot]);

  // efek dari perubahan keadaan game dan klik tombol
  useEffect(() => {
    preloadSfx();
    const offGame = useGame.subscribe((s, p) => {
      if (s.error && s.error !== p.error) errorTone();
      if (s.panel && s.panel !== p.panel) sfx(s.panel === "file" ? "page" : "door");
      if (s.judgeOpen !== p.judgeOpen) sfx("page", 1.15);
      if (s.checks && !p.checks) sfx("stamp");
      // catatan yang dimuat ulang dari penyimpanan tidak dibunyikan
      if (s.known === p.known || !p.cs || s.cs?.caseNumber !== p.cs.caseNumber) return;
      const dug = Object.keys(s.known.cells);
      if (dug.length === Object.keys(p.known.cells).length + 1) hintTone(s.known.cells[dug.at(-1)!]);
      if (s.known.gold && !p.known.gold) sfx("coins");
      if (s.known.clues.length > p.known.clues.length || (s.known.fundOk !== undefined && p.known.fundOk === undefined))
        sfx("stamp");
    });
    const offWorld = useWorld.subscribe((s, p) => {
      if (s.mapOpen !== p.mapOpen) sfx("page");
    });
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest?.("button:not(:disabled)")) sfx("click");
    };
    document.addEventListener("click", onClick);
    return () => {
      offGame();
      offWorld();
      document.removeEventListener("click", onClick);
      setMusic(null);
      setAmbience(null);
    };
  }, []);
  return null;
}
