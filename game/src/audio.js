// Audio: synthesized WebAudio bleeps, no external files.
// Created lazily on the first user gesture; every method is a no-op until then.
export function createAudio() {
  let ctx = null;
  const api = {
    ensure() {
      if (ctx) {
        if (ctx.state === "suspended") ctx.resume();
        return;
      }
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
      } catch (e) {
        ctx = null;
      }
    },
    tone(freq, dur, type, vol, when) {
      if (!ctx) return;
      const t0 = ctx.currentTime + (when || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || "square";
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(vol || 0.08, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    },
    catch() {
      this.tone(520, 0.09, "square", 0.07);
      this.tone(780, 0.12, "square", 0.06, 0.07);
    },
    gold() {
      this.tone(660, 0.08, "triangle", 0.09);
      this.tone(880, 0.08, "triangle", 0.09, 0.07);
      this.tone(1320, 0.16, "triangle", 0.08, 0.14);
    },
    miss() {
      this.tone(160, 0.28, "sawtooth", 0.09);
      this.tone(110, 0.3, "sawtooth", 0.07, 0.05);
    },
    ship() {
      this.tone(440, 0.1, "square", 0.07);
      this.tone(554, 0.1, "square", 0.07, 0.09);
      this.tone(659, 0.18, "square", 0.07, 0.18);
    },
    over() {
      this.tone(392, 0.16, "triangle", 0.09);
      this.tone(330, 0.16, "triangle", 0.09, 0.14);
      this.tone(262, 0.34, "triangle", 0.09, 0.28);
    },
  };
  return api;
}
