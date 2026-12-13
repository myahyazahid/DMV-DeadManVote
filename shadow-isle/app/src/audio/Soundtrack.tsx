// Pengarah suara: menentukan musik, suasana, dan efek dari keadaan game. Tidak menggambar apa pun.
import { useEffect } from "react";
import { shotsOf, useCutscene } from "../cutscene/store";
import { soundAt } from "../cutscene/timeline";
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
  const location = useWorld((s) => s.location);
  const id = useCutscene((s) => s.active?.id);
  const shot = useCutscene((s) => s.active?.shot ?? 0);
  const tense = useGame((s) => s.panel === "duel" || s.panel === "bribe");

  // musik + suasana: cutscene > panel tegang > lokasi
  useEffect(() => {
    const s = id ? soundAt(id, shot) : { music: tense ? ("music-duel" as const) : PLACE[location].music, amb: PLACE[location].amb, rate: 1 };
    setMusic(s.music, s.rate);
    setAmbience(s.amb);
  }, [id, shot, tense, location]);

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
      if (s.known.clues.length > p.known.clues.length || (s.known.fundOk !== undefined && p.known.fundOk === undefined)) sfx("stamp");
    });
    const offWorld = useWorld.subscribe((s, p) => {
      if (s.location !== p.location) sfx("door");
      else if (s.mapOpen !== p.mapOpen) sfx("page");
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
