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
    title: "Voices (syllables cut from human LibriVox readings, no AI)",
    items: [
      { what: "Trailin'!", by: "Rowdy Delaney", url: "https://archive.org/details/trailin_rd_librivox", license: "Public domain" },
      { what: "The Last Trail", by: "Mike Vendetti", url: "https://archive.org/details/last_trail_mv_0811_librivox", license: "Public domain" },
      { what: "Bear Creek Collection", by: "RK Wilcox", url: "https://archive.org/details/bearcreek01_howard_rkw_librivox", license: "Public domain" },
      { what: "A Texas Cowboy", by: "David Wales", url: "https://archive.org/details/texas_cowboy_dw_1401_librivox", license: "Public domain" },
      { what: "Bull Hunter", by: "Richard Kilmer", url: "https://archive.org/details/bull_hunter_1309_librivox", license: "Public domain" },
      { what: "Six Feet Four", by: "Roger Melin", url: "https://archive.org/details/sixfeetfour_1612_librivox", license: "Public domain" },
      { what: "The U.P. Trail", by: "Bob R", url: "https://archive.org/details/uptrail_1602_librivox", license: "Public domain" },
      { what: "The Range Dwellers", by: "Tom Penn", url: "https://archive.org/details/range_dwellers_1905_librivox", license: "Public domain" },
      { what: "Bill Nye and Boomerang", by: "DaleBarkley", url: "https://archive.org/details/billnyeandboomerang_2302_librivox", license: "Public domain" },
      { what: "Riders of the Purple Sage", by: "Laurie Anne Walden", url: "https://archive.org/details/riderspurplesage_law_librivox", license: "Public domain" },
      { what: "The Virginian", by: "Michelle Harris", url: "https://archive.org/details/virginian_090223_librivox", license: "Public domain" },
      { what: "A Gold Hunter's Experience", by: "Sue Anderson", url: "https://archive.org/details/gold_hunters_experience_sa_librivox", license: "Public domain" },
      { what: "The Mysterious Rider", by: "Mary Bard", url: "https://archive.org/details/mysterious_rider_1603_librivox", license: "Public domain" },
      { what: "The Life of Kit Carson", by: "Laura Victoria", url: "https://archive.org/details/life_kitcarson_1207_librivox", license: "Public domain" },
      { what: "The Man of the Desert", by: "LikeManyWaters", url: "https://archive.org/details/man_of_the_desert_2007_librivox", license: "Public domain" },
    ],
  },
];
