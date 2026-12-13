/** Sumber semua berkas di public/audio. Lisensi dicek di halaman aslinya pada 13 Des 2026. */
export type Credit = { what: string; by: string; url: string; license: string };
const oga = (slug: string) => `https://opengameart.org/content/${slug}`;

export const CREDITS: { title: string; items: Credit[] }[] = [
  {
    title: "Music",
    items: [
      { what: "Western", by: "shalpin", url: oga("western"), license: "CC-BY 3.0" },
      { what: "Western Style Song", by: "DaGameKnower", url: oga("western-style-song"), license: "CC0" },
      { what: "Old West Style", by: "Tozan", url: oga("old-west-style"), license: "CC0" },
      { what: "Lasso Lady", by: "congusbongus", url: oga("lasso-lady-seamless-loop"), license: "CC0" },
    ],
  },
  {
    title: "Sound effects",
    items: [
      { what: "RPG and UI sounds", by: "Kenney", url: "https://opengameart.org/users/kenney", license: "CC0" },
      { what: "Metal, wood and firework sounds", by: "rubberduck", url: oga("100-cc0-metal-and-wood-sfx"), license: "CC0" },
      { what: "Gunshots", by: "kurt", url: oga("gunshots"), license: "CC0" },
      { what: "Shovel Sound", by: "themightyglider", url: oga("shovel-sound"), license: "CC0" },
      { what: "Beach Ocean Waves", by: "jasinski, submitted by qubodup", url: oga("beach-ocean-waves"), license: "CC0" },
      { what: "Solo Seagull Sound Effects", by: "Rango Mango", url: oga("solo-seagull-sound-effects"), license: "CC0" },
      { what: "Mild Wind Background Noise", by: "bashar3a", url: oga("mild-wind-background-noise"), license: "CC0" },
      { what: "Crickets Ambient Noise", by: "wolfgang", url: oga("crickets-ambient-noise-loopable"), license: "CC0" },
      { what: "Loopable Dungeon Ambience", by: "JaggedStone", url: oga("loopable-dungeon-ambience"), license: "CC0" },
      { what: "Applause in a Large Hall", by: "eXpl0it3r", url: oga("applause-in-a-large-hall-or-church"), license: "CC0" },
      { what: "Clock Wind Sounds", by: "bmaczero", url: oga("clock-wind-sounds"), license: "CC0" },
    ],
  },
  {
    title: "Human voice reactions",
    items: [
      { what: "Voice Pack 1", by: "Kitty Jones (KittyJones)", url: "https://kittyjones.itch.io/kittyjones-pack1", license: "Used with credit" },
      { what: "RPG Male Vocal", by: "konakuma", url: "https://konakuma.itch.io/rpg-male-vocal", license: "Free use" },
      { what: "English recordings on Tatoeba", by: "rul (also credited as Them)", url: "https://tatoeba.org/en/user/profile/rul", license: "CC BY 4.0" },
    ],
  },
];
