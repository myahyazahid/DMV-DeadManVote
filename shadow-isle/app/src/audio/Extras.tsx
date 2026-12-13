import { MenuButton } from "../menu/MenuButton";
import { useRef } from "react";
import { canNarrate, toggleNarration, useNarration } from "./narration";
import { CREDITS } from "./credits";
import { toggleSound, useSound } from "./sound";

/** Tombol suara dan layar kredit di kepala halaman. */
export default function Extras({ creditsOnly = false }: { creditsOnly?: boolean } = {}) {
  const on = useSound((s) => s.on);
  const narration = useNarration((s) => s.on);
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <div className="extras">
      {!creditsOnly && <>
      <MenuButton/>
      <button
        className="ghost"
        aria-pressed={on}
        onClick={(e) => {
          e.currentTarget.blur(); // supaya Spasi kembali ke game, bukan ke tombol ini
          toggleSound();
        }}
      >
        Sound: {on ? "on" : "off"}
      </button>
      {canNarrate && (
        <button className="ghost" aria-pressed={narration} title="Read cutscenes aloud using your browser's English voice"
          onClick={(e) => { e.currentTarget.blur(); toggleNarration(); }}>
          Narration: {narration ? "on" : "off"}
        </button>
      )}
      </>}
      <button className="ghost" onClick={() => dialog.current?.showModal()}>
        Credits
      </button>
      <dialog ref={dialog} className="credits" onClick={(e) => e.target === dialog.current && dialog.current?.close()}>
        <div>
          <h2>Credits</h2>
          <p>Every character, building, and prop is modelled in code for this game. Cutscene narration uses your browser?s speech engine. Turn narration off to hear recorded reactions instead.</p>
          {CREDITS.map((g) => (
            <section key={g.title}>
              <h3>{g.title}</h3>
              <ul>
                {g.items.map((c) => (
                  <li key={c.url}>
                    <a href={c.url} target="_blank" rel="noreferrer">
                      {c.what}
                    </a>{" "}
                    by {c.by} <small>{c.license}</small>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <p className="handle">Voice clips were trimmed and levelled. Tatoeba recordings are licensed under{" "}
            <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>.</p>
          <button autoFocus onClick={() => dialog.current?.close()}>Close</button>
        </div>
      </dialog>
    </div>
  );
}
