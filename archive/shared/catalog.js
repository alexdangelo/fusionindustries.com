// One entry per production. To add one: put its files in programs/<id>/,
// a 4:3 screenshot in images/, and describe it here.
export const catalog = [
  {
    id: "fi_intro",
    title: "Fusion Industries",
    kind: "Intro",
    year: 1998,
    version: "v1.0b",
    poster: "images/fi_intro.png",
    about:
      "Our first contribution to the demoscene: real-time fire, written in about 16 hours over two weeks. It placed 4th at Spring Break 98, held March 20–23 at UCSD.",
    credits: [
      ["Code", "Calvrak"],
      ["Graphics", "Dominus"],
      ["Music", "“The Acid God” by Quazar / Frontline (Axel Hedfors), 1994"],
      ["Sound engine", "BWSB by Edward Schlunder"],
    ],
    // File names are case-sensitive on GitHub Pages.
    files: ["fi_intro.exe", "Acidgod.gdm", "Sb16.mse", "MSE.CFG", "fusion01.pcx", "d3_200.pcx"],
    run: "fi_intro.exe",
    // Emulated CPU speed. Scenes are timed by frame rate, so this sets the pace.
    // Try others without editing: add ?cycles=60000 (or ?cycles=max) to the page address.
    cycles: "fixed 120000",
  },
  {
    id: "fi_trnsn",
    title: "Transitions",
    kind: "Intro",
    year: 1999,
    version: "v1.0b",
    poster: "images/fi_trnsn.png",
    about: "Glowing wireframe scenes that blur and dissolve into one another. Released at Spring Break 1999 on April 3.",
    credits: [
      ["Code", "Calvrak"],
      ["Graphics", "Dominus"],
      ["Music", "“Ascension” by Master of Darkness, 1996"],
      ["Sound engine", "BWSB by Edward Schlunder"],
    ],
    files: ["fi_trnsn.exe", "ASCENSIO.GDM", "SB16.MSE", "green_ic.dat", "quik12b.dat"],
    // Its release notes require this file to be distributed with the intro.
    links: [["Original release notes", "fi_trnsn.nfo"]],
    run: "fi_trnsn.exe",
    cycles: "fixed 120000",
  },
  {
    id: "fi_sleep",
    title: "Sleep?",
    kind: "Pseudo-intro",
    year: 1998,
    version: "v1.0b",
    poster: "images/fi_sleep.png",
    about:
      "Started and finished in about 7 hours during an all-night LAN party at Dominus’ house, July 10–11. No sound.",
    credits: [["Code", "Calvrak"]],
    files: ["Fi_sleep.exe", "eye.dat"],
    run: "Fi_sleep.exe",
    cycles: "fixed 120000",
  },
  {
    id: "fi_fire",
    title: "Fire Tutorial",
    kind: "Tutorial with source",
    year: 1998,
    version: "v1.0b",
    poster: "images/fi_fire.png",
    about:
      "The fire effect from our first intro, written up in C for other coders to learn from. Press any key to start the fire, and again to put it out.",
    credits: [["Code and text", "Calvrak"]],
    files: ["FI_FIRE.EXE"],
    links: [
      ["Read the tutorial", "fi_fire.txt"],
      ["C source", "fi_fire.c"],
    ],
    run: "FI_FIRE.EXE",
    cycles: "fixed 120000",
    // On-screen buttons that send a key: [label, key code from player.js]
    keys: [["Press a key", 32]],
  },
  {
    id: "fi_dev",
    title: "FusionDev",
    kind: "Intro",
    year: 1999,
    version: "v1.0b",
    poster: "images/fi_dev.png",
    about:
      "Announces FusionDev, a game company co-founded by Calvrak, Steel and Dominus on January 27, 1999. It repeats until you press a key.",
    credits: [
      ["Code", "Calvrak"],
      ["Music", "“smalltech” by Maruku / Megawatts"],
      ["Sound engine", "BWSB by Edward Schlunder"],
    ],
    files: ["fi_dev.exe"],
    run: "fi_dev.exe",
    cycles: "fixed 120000",
    keys: [["Press a key", 32]],
  },
];
