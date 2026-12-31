// Minimal DOS player on top of the js-dos emulator core.
const base = new URL("emulator/", import.meta.url).href;

// DOM KeyboardEvent.code -> emulator key code
const KEYS = {
  Space: 32, Quote: 39, Comma: 44, Minus: 45, Period: 46, Slash: 47, Semicolon: 59, Equal: 61,
  BracketLeft: 91, Backslash: 92, BracketRight: 93, Backquote: 96,
  Escape: 256, Enter: 257, Tab: 258, Backspace: 259, Insert: 260, Delete: 261,
  ArrowRight: 262, ArrowLeft: 263, ArrowDown: 264, ArrowUp: 265,
  PageUp: 266, PageDown: 267, Home: 268, End: 269,
  ShiftLeft: 340, ControlLeft: 341, AltLeft: 342, ShiftRight: 344, ControlRight: 345, AltRight: 346,
};
for (let i = 0; i < 26; i++) KEYS["Key" + String.fromCharCode(65 + i)] = 65 + i;
for (let i = 0; i < 10; i++) KEYS["Digit" + i] = 48 + i;
for (let i = 1; i <= 12; i++) KEYS["F" + i] = 289 + i;

const conf = (item, cycles) => `[dosbox]
machine=svga_s3
memsize=16
[cpu]
core=auto
cputype=auto
cycles=${cycles}
[mixer]
nosound=false
rate=44100
[sblaster]
sbtype=sb16
sbbase=220
irq=7
dma=1
hdma=5
sbmixer=true
oplmode=auto
[dos]
xms=true
ems=true
umb=true
[autoexec]
@echo off
mount c .
c:
cls
${item.run}
`;

const HINT = "Check your connection and run it again.";

let core;
function loadCore() {
  core ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = base + "emulators.js";
    s.onload = () => {
      window.emulators.pathPrefix = base;
      resolve(window.emulators);
    };
    s.onerror = () => {
      core = undefined;
      s.remove();
      reject(new Error(`The emulator could not be downloaded. ${HINT}`));
    };
    document.head.append(s);
  });
  return core;
}

async function fetchFile(item, name) {
  const res = await fetch(new URL(`programs/${item.id}/${name}`, import.meta.url)).catch(() => undefined);
  if (!res?.ok) throw new Error(`${name} could not be downloaded${res ? ` (${res.status})` : ""}. ${HINT}`);
  return { path: name, contents: new Uint8Array(await res.arrayBuffer()) };
}

const START_TIMEOUT = 30000;

// Call from a click handler, so the browser allows sound.
export async function play(item, canvas, { cycles = item.cycles, onExit }) {
  const audio = new AudioContext({ latencyHint: "interactive" });
  audio.resume().catch(() => {});
  let ci;
  let stopped = false;
  const cleanup = [];
  const stats = { frames: 0, underruns: 0 };

  const stop = async () => {
    if (stopped) return;
    stopped = true;
    cleanup.forEach((f) => f());
    audio.close().catch(() => {});
    onExit();
    await ci?.exit().catch(() => {});
  };

  try {
    if (!audio.audioWorklet) throw new Error("This browser cannot run the emulator's sound. Try a current browser.");
    const [emu, , ...files] = await Promise.all([
      loadCore(),
      audio.audioWorklet.addModule(new URL("audio-worklet.js", import.meta.url)),
      ...item.files.map((f) => fetchFile(item, f)),
    ]);
    const boot = emu.dosboxWorker([
      ...files,
      { dosboxConf: conf(item, cycles), jsdosConf: { version: "8.5.4" } },
    ]);
    // If the emulator comes up after we gave up on it, shut it down.
    boot.then((late) => stopped && late.exit().catch(() => {}), () => {});
    let timer;
    ci = await Promise.race([
      boot,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("The emulator did not start. Reload the page and try again.")), START_TIMEOUT);
      }),
    ]).finally(() => clearTimeout(timer));

    // Sound
    const node = new AudioWorkletNode(audio, "dos-audio", {
      numberOfInputs: 0,
      outputChannelCount: [2],
      processorOptions: { rate: ci.soundFrequency() },
    });
    node.port.onmessage = () => stats.underruns++;
    const gain = audio.createGain();
    node.connect(gain).connect(audio.destination);
    ci.events().onSoundPush((s) => {
      if (stopped) return;
      const copy = s.slice();
      node.port.postMessage(copy, [copy.buffer]);
    });

    // Picture
    const ctx = canvas.getContext("2d", { alpha: false });
    let image;
    let dirty = false;
    const resize = (w, h) => {
      if (!w || !h) return;
      canvas.width = w;
      canvas.height = h;
      image = ctx.createImageData(w, h);
      image.data.fill(255);
    };
    resize(ci.width() || 320, ci.height() || 200);
    ci.events().onFrameSize(resize);
    ci.events().onFrame((rgb, rgba) => {
      const src = rgb ?? rgba;
      if (!src || stopped) return;
      const n = rgb ? 3 : 4;
      const dst = image.data;
      for (let i = 0, j = 0; j < dst.length; i += n, j += 4) {
        dst[j] = src[i];
        dst[j + 1] = src[i + 1];
        dst[j + 2] = src[i + 2];
      }
      stats.frames++;
      if (!dirty) {
        dirty = true;
        requestAnimationFrame(() => {
          dirty = false;
          ctx.putImageData(image, 0, 0);
        });
      }
    });
    ci.events().onExit(stop);
    // Some programs corrupt DOS memory and crash the emulator as they quit
    // (fi_fire overruns its buffer). Treat that as the program ending.
    ci.events().onMessage((type, ...args) => {
      if (type === "error" && args.join(" ").startsWith("[panic]")) stop();
    });

    // Keyboard, only while the screen has focus
    const held = new Set();
    const key = (down) => (e) => {
      const code = KEYS[e.code];
      if (!code || e.metaKey) return;
      // Tab must still move focus, or keyboard users would be trapped here.
      if (e.code === "Tab" || e.code.startsWith("Shift")) return;
      e.preventDefault();
      if (e.repeat) return;
      if (down) held.add(code);
      else held.delete(code);
      ci.sendKeyEvent(code, down);
    };
    // Keys still down when focus leaves would otherwise stay down in the program.
    const release = () => {
      held.forEach((code) => ci.sendKeyEvent(code, false));
      held.clear();
    };
    const kd = key(true);
    const ku = key(false);
    canvas.addEventListener("keydown", kd);
    canvas.addEventListener("keyup", ku);
    canvas.addEventListener("blur", release);
    cleanup.push(() => {
      canvas.removeEventListener("keydown", kd);
      canvas.removeEventListener("keyup", ku);
      canvas.removeEventListener("blur", release);
    });

    // Pause in background tabs
    const vis = () => {
      if (document.hidden) {
        ci.pause();
        audio.suspend();
      } else {
        node.port.postMessage("reset");
        ci.resume();
        audio.resume();
      }
    };
    document.addEventListener("visibilitychange", vis);
    cleanup.push(() => document.removeEventListener("visibilitychange", vis));
    if (document.hidden) vis();

    return {
      stop,
      stats,
      audio,
      gain,
      press(code) {
        if (stopped) return;
        ci.sendKeyEvent(code, true);
        setTimeout(() => stopped || ci.sendKeyEvent(code, false), 80);
      },
      setMuted(m) {
        gain.gain.value = m ? 0 : 1;
      },
    };
  } catch (err) {
    // Nothing may be left running if start-up fails at any point.
    stopped = true;
    cleanup.forEach((f) => f());
    audio.close().catch(() => {});
    ci?.exit().catch(() => {});
    throw err;
  }
}
