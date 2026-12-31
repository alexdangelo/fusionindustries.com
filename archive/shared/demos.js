// Wires the Run, Stop, Mute and Fullscreen buttons on the Demos page.
// The page itself is plain HTML written by build.py; this only starts the emulator.
import { catalog } from "./catalog.js";
import { play } from "./player.js";

const param = new URLSearchParams(location.search).get("cycles");
const cycles = /^\d+$/.test(param) ? `fixed ${param}` : param === "max" ? "max" : undefined;
let current; // the running player; only one demo runs at a time
let starting = false; // true from a Run click until that demo is up or has failed

for (const item of catalog) {
  const el = document.querySelector(`#${CSS.escape(item.id)} .player`);
  if (!el) continue;
  const $ = (s) => el.querySelector(s);
  const run = $(".run");
  const canvas = $("canvas");
  const status = $(".status");
  const mute = $(".mute");
  const full = $(".full");
  let muted = false;
  let mine;

  const setState = (s) => {
    el.dataset.state = s;
    run.disabled = s === "loading";
    run.textContent = s === "loading" ? "Loading…" : "Run";
  };
  run.hidden = false;

  run.addEventListener("click", async () => {
    if (starting) return;
    starting = true;
    status.textContent = "";
    setState("loading");
    try {
      await current?.stop();
      const player = await play(item, canvas, {
        cycles,
        onExit() {
          // A player that was already replaced must not clear its successor.
          if (current === player) current = undefined;
          if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
          setState("idle");
        },
      });
      current = mine = player;
      player.setMuted(muted);
      setState("running");
      canvas.focus({ preventScroll: true });
    } catch (err) {
      console.error(err);
      setState("idle");
      status.textContent = err?.message || "The demo could not be started.";
    } finally {
      starting = false;
    }
  });
  $(".start").addEventListener("click", () => run.click()); // the bar's own Run button
  $(".stop").addEventListener("click", () => mine?.stop());
  mute.addEventListener("click", () => {
    muted = !muted;
    mute.textContent = muted ? "Unmute" : "Mute";
    el.toggleAttribute("data-muted", muted); // the stylesheet swaps the speaker icon
    mine?.setMuted(muted);
    canvas.focus({ preventScroll: true });
  });
  if (!document.fullscreenEnabled) full.hidden = true;
  full.addEventListener("click", async () => {
    await $(".screen").requestFullscreen().catch(() => {});
    canvas.focus({ preventScroll: true });
  });
  for (const b of el.querySelectorAll("[data-key]")) {
    b.addEventListener("click", () => {
      mine?.press(Number(b.dataset.key));
      canvas.focus({ preventScroll: true });
    });
  }
}
