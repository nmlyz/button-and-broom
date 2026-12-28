// Every sound is synthesised: granite rumble, broom swish, clacks, chimes.
export class RinkAudio {
  constructor() { this.ctx = null; this.enabled = true; this.slideGain = null; this.sweepGain = null; }
  ensure() {
    if (this.ctx || !this.enabled) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = 0.8;
    this.master.connect(this.ctx.destination);
    this.slideGain = this.loopNoise(420, 0.7);
    this.sweepGain = this.loopNoise(2600, 1.4);
  }
  loopNoise(freq, q) {
    const len = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const white = Math.random() * 2 - 1; last = (last + 0.04 * white) / 1.04; data[i] = last * 3.2; }
    const src = this.ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = q;
    const gain = this.ctx.createGain(); gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(this.master); src.start();
    return gain;
  }
  setSlide(speed, sweeping) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.slideGain.gain.setTargetAtTime(Math.min(0.16, speed / 2600), t, 0.08);
    this.sweepGain.gain.setTargetAtTime(sweeping && speed > 20 ? 0.11 : 0, t, 0.05);
  }
  tone(freq, dur, type = 'sine', vol = 0.16, when = 0, glide = 0) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (glide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + glide), t + dur);
    gain.gain.setValueAtTime(vol, t); gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.master); osc.start(t); osc.stop(t + dur + 0.02);
  }
  clack(strength) {
    if (!this.ctx || !this.enabled) return;
    const v = Math.min(0.5, 0.06 + strength / 700);
    this.tone(1900 + Math.random() * 500, 0.07, 'triangle', v);
    this.tone(340, 0.1, 'sine', v * 0.8);
  }
  release() { this.tone(220, 0.18, 'sine', 0.1, 0, 160); }
  score(points) { [523, 659, 784, 1047].slice(0, 2 + Math.min(2, points)).forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.15, i * 0.11)); }
  horn() { this.tone(392, 0.5, 'sawtooth', 0.05); this.tone(587, 0.5, 'sawtooth', 0.04, 0.02); }
  toggle() { this.enabled = !this.enabled; if (!this.enabled) this.setSlide(0, false); return this.enabled; }
}
