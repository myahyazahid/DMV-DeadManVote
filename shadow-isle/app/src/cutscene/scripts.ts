// Semua cutscene sebagai data: daftar shot berisi kamera, posisi tokoh, dan satu baris dialog.
// Pemutarnya ada di Stage.tsx (3D) dan Overlay.tsx (dialog). Teks berbahasa Inggris sesuai PRD.
import type { Reaction } from "../audio/reactions";
import type { Ambience, Music, Sfx } from "../audio/sound";
import type { CastId } from "../world/toon/cast";
import type { P2, P3 } from "../world/toon/geo";
import type { Mode } from "../world/toon/rig";
import type { PropId, SetId } from "./sets";

export type ActorId = CastId | PropId;
export type Pose = {
  /** posisi di tanah [x, z] */
  at?: P2;
  /** bergerak ke sini selama shot */
  to?: P2;
  y?: number;
  /** arah hadap (radian). 0 = ke +z */
  rot?: number;
  mode?: Mode;
  /** properti dibawa tokoh ini */
  carriedBy?: CastId;
  hidden?: boolean;
  /** jumlah kunci yang sudah diputar (khusus mesin) */
  lit?: number;
};
export type Shot = {
  /** lama shot dalam detik (minimal; teks panjang otomatis diberi waktu baca) */
  dur: number;
  cam: [pos: P3, look: P3];
  to?: [pos: P3, look: P3];
  actors?: Partial<Record<ActorId, Pose>>;
  line?: { who?: CastId; text: string; voice?: Reaction | "outcome" };
  set?: SetId;
  /** teks besar di tengah layar */
  big?: string;
  title?: { name: string; tagline: string };
  /** layar judul: kamera berayun sampai pemain menekan Play */
  gate?: boolean;
  fx?: "fireworks" | "flash";
  /** berulang sampai transaksi FHE selesai. `wait` tampil di pojok selama menunggu */
  hold?: { wait: string };
  /** musik dan suasana berlaku sampai shot lain mengubahnya. null = hening */
  music?: Music | null;
  amb?: Ambience | null;
  /** kecepatan putar musik */
  rate?: number;
  /** efek: nama dan detik ke berapa */
  sfx?: [name: Sfx, at: number][];
  /** efek yang diulang selama shot ini */
  loop?: Sfx;
};
export type Cutscene = { set: SetId; music: Music | null; amb: Ambience | null; shots: Shot[] };

const E = Math.PI / 2; // menghadap timur (+x)
const W = -Math.PI / 2;
const N = Math.PI;

/** Hitung mundur + hasil, dipakai ronde pertama (dengan pembuka) dan ronde berikutnya. */
const countdown: Shot[] = [
  {
    dur: 1.2,
    cam: [[-2.4, 1.9, 8.6], [-4.5, 1.6, 7.5]],
    big: "3",
    sfx: [["cock", 0]],
    actors: { william: { at: [-4.5, 7.5], rot: E }, rusty: { at: [4.5, 7.5], rot: W } },
  },
  { dur: .92, to: [[3,1.8,8.3],[4.5,1.6,7.5]], cam: [[2.4, 1.9, 8.6], [4.5, 1.6, 7.5]], big: "2", sfx: [["cock", 0]] },
  {
    dur: 5,
    cam: [[-1.2, 1.1, 16.2], [0, 1.6, 7.5]],
    to: [[.5, .7, 14.2], [0, 1.6, 7.5]],
    big: "1",
    music: null,
    loop: "tick",
    actors: { tumbleweed: { at: [-7, 9.4], to: [7, 9.0] } },
    hold: { wait: "Both moves are encrypted. The contract is comparing them without opening either." },
  },
  {
    dur: 3,
    cam: [[2.2, 1.8, 9.6], [4.5, 1.5, 7.5]],
    big: "DRAW!",
    sfx: [["shot", 0]],
    fx: "flash",
    actors: { rusty: { mode: "talk" }, tumbleweed: { hidden: true } },
    line: { voice: "outcome", who: "rusty", text: "{result}" },
  },
];

export const CUTSCENES = {
  farewell:{set:"pierDay",music:"music-theme",amb:"amb-waves",shots:[
    {dur:5,cam:[[-5,2.4,7],[0,1.3,3]],to:[[-4,2,6],[0,1.3,3]],
     actors:{maize:{at:[-.8,3],mode:"wave"},william:{at:[.8,3],rot:-1.5},ruby:{at:[-1,1],mode:"wave"},rusty:{at:[1,1],mode:"wave"},ship:{at:[4.4,9.5]}},
     line:{who:"maize",text:"I packed you two slices. The little one’s for Ballot. He’ll see you off."}},
    {dur:6,cam:[[-7,4,5],[2,1,6]],to:[[-10,5,11],[3,1,12]],
     actors:{ship:{to:[4.4,19]},william:{at:[3.6,7.7],to:[3.6,17.2],y:1.13,rot:-2.3,mode:"wave"}},
     line:{text:"Ballot ran the length of the pier. For a moment William thought he might keep going."}},
    {dur:6,cam:[[-10,5,11],[3,1,12]],to:[[-13,9,8],[3,1,17]],
     actors:{ship:{to:[4.4,28]},william:{to:[3.6,26.2]}},
     title:{name:"Dead Men Vote",tagline:"Music by shalpin · DaGameKnower · Tozan · Full credits in the menu"}}
  ]},
  /** Film pembuka saat game dibuka: layar judul, lalu kisah pulau. Setelahnya kamera terbang ke kota (Player.tsx). */
  opening: {
    set: "pier",
    music: "music-theme",
    amb: "amb-waves",
    shots: [
      {
        gate: true,
        dur: 16,
        cam: [[-14, 5.5, 24], [1, 3.4, 4]],
        to: [[-10.5, 6.4, 26], [1, 3.8, 4]],
        actors: { ship: { at: [4.4, 9.5] } },
        title: { name: "DMV: Dead Men Vote", tagline: "Count every vote. Read none of them." },
      },
      {
        set: "dusty",
        dur: 6,
        music: "music-town",
        amb: "amb-wind",
        cam: [[7.4, 2.9, 14.4], [1.2, 1.2, 7]],
        to: [[5.2, 2.5, 13.2], [0.9, 1.2, 7]],
        actors: {
          ship: { hidden: true },
          stand: { at: [0, 7] },
          box: { at: [0, 7], y: 0.75 },
          maize: { at: [-1.25, 7.1], rot: 1.1, mode: "talk" },
          ruby: { at: [1.35, 7.2], rot: W },
          pebble: { at: [2.6, 7.5], rot: W },
          rusty: { at: [3.8, 7.1], rot: W },
        },
        line: { voice: "remember", text: "Long ago, the people of Shadow Isle made a promise. Every four years, every voice counts." },
      },
      {
        dur: 5.5,
        sfx: [["cheer", 0.2]],
        cam: [[1.9, 1.9, 13.4], [0.1, 1.7, 7]],
        to: [[0.9, 1.6, 11.2], [0, 1.75, 7]],
        actors: {
          stand: { hidden: true },
          box: { hidden: true },
          rusty: { hidden: true },
          maize: { at: [-2.3, 9.4], rot: 2.6, mode: "idle" },
          pebble: { at: [-1.2, 9.9], rot: 2.9 },
          ruby: { at: [2.6, 9.2], rot: -2.5 },
          fatwell: { at: [0, 7], rot: 0.1, mode: "wave" },
        },
        line: { voice: "thankYou", text: "Then Buckley Fatwell won the vote. And won. And won again. Seven times in a row." },
      },
      {
        set: "dustyNight",
        dur: 6,
        music: null,
        amb: "amb-crickets",
        cam: [[-25.2, 2.5, 14.2], [-28.6, 0.7, 5.6]],
        to: [[-26.6, 2.0, 13], [-28.6, 0.8, 5.6]],
        actors: {
          fatwell: { hidden: true },
          maize: { hidden: true },
          ruby: { hidden: true },
          pebble: { hidden: true },
          jack: { at: [-33, 6.7], to: [-26.6, 6.5], mode: "walk" },
          realBox: { carriedBy: "jack" },
          graves: { at: [0, 0] },
        },
        line: { voice: "thinking", text: "Ninety-nine point seven percent, every single time. Even the graveyard voted for him." },
      },
      {
        dur: 5.5,
        sfx: [["page", 0.4]],
        cam: [[1.5, 1.5, 23.9], [0.1, 1.0, 20.2]],
        to: [[1.0, 1.4, 23.0], [0, 1.1, 20.0]],
        actors: {
          realBox: { hidden: true },
          graves: { hidden: true },
          jack: { at: [-0.75, 18.9], rot: 0.35, mode: "idle" },
          bonfire: { at: [0.75, 20.1] },
          ballot: { carriedBy: "jack" },
        },
        line: { voice: "theyLie", text: "And anyone who asked to see the count was shown a fire instead." },
      },
      {
        set: "valley",
        dur: 6.5,
        music: "music-town",
        sfx: [["key", 0.5]],
        cam: [[-1.6, 2.2, 3.4], [-3.6, 1.5, -2.4]],
        to: [[-2.4, 1.9, 1.5], [-3.6, 1.5, -2.4]],
        actors: {
          jack: { hidden: true },
          ada: { at: [-4.2, -2.4], rot: 0.5, mode: "wave" },
          bonfire: { hidden: true },
          ballot: { at: [-2.75, -1.9], y: 1.45, rot: 0.25, carriedBy: undefined },
        },
        line: { voice: "hmm", text: "Far away, a banished scientist invented a strange new ink. A machine can count it. Nobody can read it." },
      },
      {
        set: "pier",
        dur: 5.5,
        music: "music-theme",
        amb: "amb-waves",
        sfx: [["gull", 0.4]],
        cam: [[-4.2, 2.3, 6.2], [0, 1.4, 9]],
        to: [[-3.4, 2.0, 2.6], [0, 1.5, 5.4]],
        actors: {
          ada: { hidden: true },
          ballot: { hidden: true },
          ship: { at: [4.4, 9.5] },
          william: { at: [0, 10.6], to: [0, 4.6], mode: "walk" },
        },
        line: { voice: "morning", text: "All the island needed was someone to ask the right questions. One foggy morning, a detective stepped off the boat." },
      },
      {
        dur: 5,
        cam: [[-1.5, 1.2, 0.9], [0, 1.6, 4.6]],
        to: [[-0.8, 1.35, 1.6], [0, 1.65, 4.6]],
        actors: { william: { rot: N + 0.15, mode: "idle" } },
        line: { voice: "hereWeGo", text: "That detective is you. Find the truth, and give the island one honest count." },
      },
    ],
  },

  /** C1 + C2: suara ditukar, surat suara hangus. Menutup startCase. */
  prologue: {
    set: "dusty",
    music: "music-town",
    amb: "amb-wind",
    shots: [
      {
        dur: 4,
        cam: [[1.0, 2.0, 12.0], [0.1, 1.2, 7]],
        to: [[0.6, 1.9, 11.4], [0.1, 1.2, 7]],
        actors: {
          william: { at: [1.8, 6.5], rot: -0.9, mode: "idle" },
          stand: { at: [0, 7] },
          box: { at: [0, 7], y: 0.75 },
          maize: { at: [-1.3, 7], rot: 0.7 },
        },
        line: { voice: "hmm", who: "maize", text: "Funny. My ballot box was a different colour this morning." },
      },
      {
        dur: 3.5,
        music: "music-chase",
        sfx: [["crate", 0.1]],
        cam: [[3.6, 1.6, 14], [0.6, 1.2, 7.6]],
        to: [[4.6, 1.6, 13.8], [7.4, 1.2, 8.6]],
        actors: {
          jack: { at: [0.2, 8.2], to: [9.0, 8.8], rot: E, mode: "run" },
          realBox: { carriedBy: "jack" },
          maize: { rot: 0.9, mode: "nervous" },
        },
        line: { voice: "comingThrough", who: "jack", text: "Out of the way! Official election business!" },
      },
      {
        set: "dustyNight",
        dur: 4.5,
        music: null,
        amb: "amb-crickets",
        sfx: [["fireworks", 0], ["cheer", 0.3]],
        cam: [[1.2, 1.3, 13], [0, 1.9, 7]],
        to: [[0.8, 1.3, 11.8], [0, 1.9, 7]],
        fx: "fireworks",
        actors: {
          jack: { hidden: true },
          realBox: { hidden: true },
          box: { hidden: true },
          stand: { hidden: true },
          maize: { at: [-4.2, 1.8], rot: 0.4, mode: "idle" },
          william: { at: [-5.6, 2.4], rot: 1.2 },
          fatwell: { at: [0, 7], rot: 0.1 },
        },
        line: { voice: "alright", who: "fatwell", text: "99.7 percent! What a surprise. Again!" },
      },
      {
        dur: 4,
        cam: [[-3.4, 1.9, 5.2], [-4.9, 1.5, 2]],
        fx: "fireworks",
        actors: { maize: { rot: -0.45 } },
        line: { voice: "surprised", who: "maize", text: "Even my husband voted for him. He has been dead for twelve years." },
      },
      {
        dur: 3.2,
        cam: [[-3.2, 2.0, 14.6], [-3.8, 1.3, 9.2]],
        to: [[-3.4, 1.9, 13.8], [-3.9, 1.3, 9.2]],
        actors: {
          maize: { hidden: true },
          fatwell: { hidden: true },
          william: { at: [-2.8, 9], rot: -1.2 },
          petugas: { at: [-7.2, 11], to: [-4.7, 9.2], rot: 1.2, mode: "walk" },
          ballot: { carriedBy: "petugas" },
        },
        line: { voice: "hey", who: "petugas", text: "Psst. Detective. Over here." },
      },
      {
        dur: 5,
        cam: [[-3.7, 1.9, 12.6], [-4.3, 0.9, 9.2]],
        to: [[-3.9, 1.8, 12.0], [-4.3, 0.9, 9.2]],
        sfx: [["page", 0.2]],
        actors: { petugas: { rot: 0.3, mode: "talk" } },
        line: { voice: "nowThen", who: "petugas", text: "This ballot survived the fire. A machine can count its ink, but no one can read it." },
      },
      {
        dur: 4,
        cam: [[-4.6, 1.9, 13], [-3.7, 1.3, 9.1]],
        actors: { petugas: { rot: 1.1 } },
        line: { voice: "digDeep", who: "petugas", text: "The real boxes are buried in Old Ruby Mine. Then find Dr. Quill!" },
      },
    ],
  },

  /** C4: standoff. Menutup transaksi duel ronde pertama. */
  standoff: {
    set: "dusty",
    music: "music-duel",
    amb: "amb-wind",
    shots: [
      {
        dur: 3.6,
        cam: [[-7.6, 1.8, 10.6], [0, 1.3, 7.4]],
        to: [[-7.0, 1.6, 10.2], [0, 1.3, 7.4]],
        actors: {
          william: { at: [-4.5, 7.5], rot: E },
          rusty: { at: [4.5, 7.5], rot: W },
          tumbleweed: { at: [6, 11], to: [-3, 5.4] },
        },
        line: { voice: "dare", who: "rusty", text: "Pick your move, stranger. Mine has been locked since sunrise." },
      },
      ...countdown,
    ],
  },
  /** C4 versi pendek untuk ronde 2 dan 3. */
  draw: { set: "dusty", music: "music-duel", amb: "amb-wind", shots: countdown },

  /** C9: Dr. Ada menjelaskan Kunci Lima Penjaga (FHE + KMS untuk juri). */
  fiveKeys: {
    set: "valley",
    music: "music-town",
    amb: "amb-crickets",
    shots: [
      {
        dur: 4.5,
        cam: [[-2.8, 1.9, 2.0], [-3.2, 1.3, -2.4]],
        actors: { ada: { at: [-4.2, -2.4], rot: 0.9 }, william: { at: [-2.0, -2.4], rot: -1.1 } },
        line: { voice: "outcome", who: "ada", text: "{verdict}" },
      },
      {
        dur: 5,
        cam: [[-3.4, 1.8, 1.0], [-4.2, 1.4, -2.4]],
        to: [[-3.5, 1.8, 0.5], [-4.2, 1.4, -2.4]],
        line: { voice: "hmm", who: "ada", text: "Now for election day. My Shadow Ink lets a machine add up votes that it cannot read." },
      },
      {
        dur: 5.5,
        cam: [[-2.4, 2.0, 3.4], [-3.2, 1.8, -2.4]],
        to: [[-2.8, 2.1, 2.9], [-3.2, 1.9, -2.4]],
        sfx: [["key", 0.3]],
        actors: { keys: { at: [-3.1, -2.4], y: 2.7 } },
        line: { voice: "why", who: "ada", text: "But ink is worthless if one man holds the key. So I broke the key into five pieces." },
      },
      {
        dur: 5.5,
        cam: [[-3.3, 1.8, 1.4], [-4.0, 1.6, -2.4]],
        line: { voice: "who", who: "ada", text: "Granny, Rusty, Ruby, Pebble, and one of Fatwell's own. Nobody can open the count alone. Not even me." },
      },
      {
        dur: 5,
        cam: [[-0.6, 2.8, 5.4], [-3.5, 1.9, -2]],
        to: [[-0.2, 3.0, 6.2], [-3.5, 2.0, -2]],
        line: { voice: "see", text: "The blockchain works the same way. Zama splits its key across a network, and most of it must agree to open anything." },
      },
    ],
  },

  /** C10: tawaran sogokan. Pilihannya di panel setelah ini. */
  bribe: {
    set: "dusty",
    music: "music-duel",
    amb: "amb-wind",
    shots: [
      {
        dur: 3.8,
        sfx: [["coins", 0.7]],
        cam: [[8.7, 1.9, 4.2], [8.0, 1.3, -1.3]],
        to: [[8.5, 1.8, 3.6], [8.0, 1.3, -1.3]],
        actors: { jack: { at: [8.9, -1.7], rot: -0.9 }, william: { at: [7.0, -0.9], rot: 2.0 } },
        line: { voice: "heyYou", who: "jack", text: "Fifty GOLD, detective. All you do is vote Fatwell tomorrow." },
      },
      {
        dur: 3.4,
        cam: [[7.3, 1.8, 0.9], [8.9, 1.6, -1.7]],
        line: { voice: "gotThat", who: "jack", text: "Then you show us your ballot. Simple." },
      },
      {
        dur: 4.4,
        cam: [[9.6, 1.9, 1.5], [7.0, 1.5, -0.9]],
        to: [[9.3, 1.8, 1.1], [7.0, 1.5, -0.9]],
        line: { voice: "truth", text: "Except there is nothing to show. An encrypted ballot cannot prove how you voted, not even if you want it to." },
      },
    ],
  },

  /** C11: Lima Penjaga memutar kunci. Menutup castVote + public decryption. */
  fiveKeepers: {
    set: "dusty",
    music: null,
    amb: "amb-wind",
    shots: [
      {
        dur: 4,
        cam: [[-6, 3.4, 14.5], [0, 1.4, 7]],
        to: [[-3.5, 3.0, 14.5], [0, 1.4, 7]],
        actors: {
          engine: { at: [0, 7], lit: 0 },
          maize: { at: [-3.1, 7.2], rot: 1.1 },
          rusty: { at: [-1.8, 5.5], rot: 0.5 },
          ruby: { at: [0, 4.9], rot: 0 },
          pebble: { at: [1.8, 5.5], rot: -0.5 },
          tibbs: { at: [3.1, 7.2], rot: -1.1 },
        },
        line: { voice: "shallWe", text: "Every ballot is in, and still sealed. Five keepers step up with five keys." },
      },
      { dur: 1.7, sfx: [["key", 0.2]], cam: [[-1.5, 1.9, 9.8], [-3.0, 1.5, 7.2]], actors: { maize: { mode: "wave" }, engine: { lit: 1 } } },
      { dur: 1.7, sfx: [["key", 0.2]], cam: [[-0.2, 1.9, 8.8], [-1.8, 1.6, 5.5]], actors: { maize: { mode: "idle" }, rusty: { mode: "wave" }, engine: { lit: 2 } } },
      { dur: 1.7, sfx: [["key", 0.2]], cam: [[1.6, 2.3, 8.2], [0, 1.7, 4.9]], actors: { rusty: { mode: "idle" }, ruby: { mode: "wave" }, engine: { lit: 3 } } },
      { dur: 1.7, sfx: [["key", 0.2]], cam: [[2.2, 2.0, 9.4], [1.9, 1.3, 5.5]], actors: { ruby: { mode: "idle" }, pebble: { mode: "wave" }, engine: { lit: 4 } } },
      {
        dur: 6,
        loop: "tick",
        cam: [[1.0, 1.9, 9.8], [3.0, 1.5, 7.2]],
        to: [[1.7, 1.8, 9.9], [3.0, 1.5, 7.2]],
        actors: { pebble: { mode: "idle" }, tibbs: { mode: "nervous" } },
        line: { voice: "whatToDo", who: "tibbs", text: "One moment. I had it right here. I need three stamps before I can use a key." },
        hold: { wait: "The key network is opening the totals. Single ballots stay sealed." },
      },
      {
        dur: 5,
        cam: [[0, 2.2, 13.4], [0, 1.8, 6.6]],
        to: [[0, 2.6, 14.6], [0, 2.1, 6.6]],
        fx: "fireworks",
        music: "music-theme",
        sfx: [["key", 0], ["cheer", 0.4], ["fireworks", 0.4]],
        actors: { tibbs: { mode: "wave" }, maize: { mode: "wave" }, ruby: { mode: "wave" }, pebble: { mode: "wave" }, rusty: { mode: "nervous" }, engine: { lit: 5 } },
        big: "{maize} : {fatwell}",
        line: { voice: "done", text: "Granny Maize {maize}, Governor Fatwell {fatwell}." },
      },
    ],
  },

  /** C12, ending utama. */
  endingMaize: {
    set: "pierDay",
    music: "music-theme",
    amb: "amb-waves",
    shots: [
      {
        dur: 4.6,
        cam: [[-3.6, 2.0, 4.4], [0, 1.4, 0.8]],
        to: [[-3.0, 1.9, 4.0], [0, 1.4, 0.8]],
        actors: { ribbon: { at: [0, 1.9] }, fatwell: { at: [0, 0.9], rot: 0 }, rusty: { at: [-7, -1.5], rot: 1.4 } },
        line: { voice: "alrightThen", who: "fatwell", text: "Construction of this dock is proceeding exactly as planned!" },
      },
      {
        dur: 4.2,
        cam: [[1.9, 2.0, 5.4], [-0.6, 1.3, 0.8]],
        actors: { rusty: { to: [-1.5, 0.9], rot: E, mode: "walk" }, fatwell: { rot: -0.8, mode: "nervous" } },
        line: { voice: "enough", who: "rusty", text: "Governor, you lost. And this time, somebody counted." },
      },
      {
        dur: 4.4,
        cam: [[-1.4, 1.9, 5.8], [0.4, 1.05, 0.4]],
        to: [[-1.0, 1.8, 5.4], [0.4, 1.05, 0.4]],
        actors: {
          rusty: { hidden: true },
          fatwell: { hidden: true },
          ribbon: { hidden: true },
          maize: { at: [0.3, 0.6], rot: -0.2 },
          ada: { at: [1.9, 0.1], rot: -0.3 },
          william: { at: [-1.4, 0.1], rot: 0.5 },
        },
        line: { voice: "thankYouMaize", who: "maize", text: "Right. Who here can hold a hammer? That dock will not build itself." },
      },
      {
        dur: 4.6,
        cam: [[-8, 3.6, 12], [0, 1.6, 0]],
        to: [[-10, 4.6, 15], [0, 2.0, 0]],
        fx: "fireworks",
        sfx: [["cheer", 0], ["fireworks", 0.3]],
        actors: { maize: { mode: "wave" }, ada: { mode: "wave" }, ruby:{at:[-2,-1],mode:"wave"},tibbs:{at:[2,-1],mode:"wave"},pebble:{at:[0,-1.5],mode:"wave"} },
        line: { voice: "done", text: "{maize} votes to {fatwell}. The first honest count in twenty-eight years." },
      },
    ],
  },
  /** C12, ending satir: Fatwell menang jujur. */
  endingFatwell: {
    set: "pierDay",
    music: null,
    amb: "amb-crickets",
    shots: [
      {
        dur: 4.6,
        cam: [[-3.6, 2.0, 4.4], [0, 1.4, 0.8]],
        to: [[-3.0, 1.9, 4.0], [0, 1.4, 0.8]],
        actors: {
          ribbon: { at: [0, 1.9] },
          fatwell: { at: [0, 0.9], rot: 0 },
          maize: { at: [-2.9, -0.2], rot: 1.0 },
          ada: { at: [3.1, 0.2], rot: -0.9 },
          william: { at: [4.4, 0.9], rot: -1.1 },
        },
        line: { voice: "isThatSo", who: "fatwell", text: "They chose me! And I did not even have to cheat! Wait, how did that happen?" },
      },
      {
        dur: 5.2,
        music: "music-town",
        rate: 0.8,
        amb: "amb-waves",
        cam: [[2.1, 1.7, 4.7], [3.6, 1.05, 0.4]],
        line: { voice: "sigh", who: "ada", text: "Democracy does not promise a good choice, William. Only that the choice is really yours." },
      },
      {
        dur: 4.6,
        cam: [[-8, 3.6, 12], [0, 1.6, 0]],
        to: [[-10, 4.6, 15], [0, 2.0, 0]],
        fx: "fireworks",
        sfx: [["cheer", 0], ["fireworks", 0.3]],
        actors: { fatwell: { mode: "wave" } },
        line: { voice: "thinking", text: "{fatwell} votes to {maize}. The wrong man, perhaps. But the first honest count in twenty-eight years." },
      },
    ],
  },
} satisfies Record<string, Cutscene>;

export type CutsceneId = keyof typeof CUTSCENES;

/** Waktu baca: minimal durasi shot, lebih lama kalau dialognya panjang. */
export const shotSeconds = (s: Shot, text?: string) => Math.max(s.dur, text ? 1.1 + text.length * 0.052 : 0);
export const fill = (text: string, vars: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? "");
