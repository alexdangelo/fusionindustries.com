// Plays the emulator's mono stream. The emulator delivers samples ~12% faster than
// the rate it reports, so the real rate is measured here and resampled to the output.
const CAP = 1 << 17;

class DosAudio extends AudioWorkletProcessor {
  constructor({ processorOptions }) {
    super();
    this.buf = new Float32Array(CAP);
    this.w = 0; // total samples written
    this.r = 0; // read position (fractional)
    this.rate = processorOptions.rate * 1.118;
    this.playing = false;
    this.markTime = -1;
    this.markCount = 0;
    this.last = 0;
    this.port.onmessage = ({ data }) => {
      if (data === "reset") {
        this.r = this.w;
        this.playing = false;
        this.markTime = -1;
        return;
      }
      for (let i = 0; i < data.length; i++) this.buf[(this.w + i) % CAP] = data[i];
      this.w += data.length;
      this.measure();
    };
  }

  measure() {
    if (this.markTime < 0) {
      this.markTime = currentTime;
      this.markCount = this.w;
      return;
    }
    const dt = currentTime - this.markTime;
    if (dt < 2) return;
    const seen = (this.w - this.markCount) / dt;
    // Ignore windows disturbed by a stall.
    if (Math.abs(seen / this.rate - 1) < 0.2) this.rate += (seen - this.rate) * 0.3;
    this.markTime = currentTime;
    this.markCount = this.w;
  }

  process(_, [out]) {
    const ch = out[0];
    const target = this.rate * 0.12;
    let fill = this.w - this.r;
    if (!this.playing && fill >= target) this.playing = true;
    if (fill > target * 4) {
      this.r = this.w - target;
      fill = target;
    }
    // Nudge speed by at most 0.5% (inaudible) to hold the buffer at its target.
    const nudge = Math.max(-0.005, Math.min(0.005, (fill / target - 1) * 0.01));
    const step = (this.rate / sampleRate) * (1 + nudge);
    for (let i = 0; i < ch.length; i++) {
      if (this.playing && this.w - this.r < 2) {
        this.playing = false;
        this.port.postMessage("underrun");
      }
      if (this.playing) {
        const k = Math.floor(this.r);
        const a = this.buf[k % CAP];
        this.last = a + (this.buf[(k + 1) % CAP] - a) * (this.r - k);
        this.r += step;
      } else {
        this.last *= 0.99; // fade instead of clicking
      }
      ch[i] = this.last;
    }
    for (let c = 1; c < out.length; c++) out[c].set(ch);
    return true;
  }
}
registerProcessor("dos-audio", DosAudio);
