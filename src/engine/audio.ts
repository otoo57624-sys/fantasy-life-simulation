// AudioEngine: procedurally synthesised ambience and interface sounds (Web Audio). Never autoplays.
export interface AudioSettings { master: number; music: number; sfx: number; muted: boolean; musicOn: boolean; ambience: 'none' | 'town' | 'wind' }
export const DEFAULT_AUDIO: AudioSettings = { master: 0.7, music: 0.5, sfx: 0.6, muted: false, musicOn: false, ambience: 'none' };

type Ctx = AudioContext;
class AudioEngine {
  private ctx: Ctx | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private ambNodes: AudioNode[] = [];
  private ambKind: string = 'none';
  settings: AudioSettings = { ...DEFAULT_AUDIO };

  private ensure(): Ctx | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.musicGain = this.ctx.createGain(); this.sfxGain = this.ctx.createGain(); this.ambGain = this.ctx.createGain();
      this.musicGain.connect(this.master); this.sfxGain.connect(this.master); this.ambGain.connect(this.master); this.master.connect(this.ctx.destination);
      this.apply();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }
  apply() {
    if (!this.ctx || !this.master || !this.musicGain || !this.sfxGain || !this.ambGain) return;
    const s = this.settings;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(s.muted ? 0 : s.master, t, 0.05);
    this.musicGain.gain.setTargetAtTime(s.music * 0.35, t, 0.1);
    this.sfxGain.gain.setTargetAtTime(s.sfx * 0.5, t, 0.05);
    this.ambGain.gain.setTargetAtTime(s.music * 0.4, t, 0.1);
  }
  configure(s: AudioSettings) {
    const prev = this.settings;
    this.settings = s;
    this.apply();
    if (this.ctx) {
      if (s.musicOn && !s.muted) this.startMusic(); else this.stopMusic();
      if (s.ambience !== prev.ambience || s.muted) this.setAmbience(s.muted ? 'none' : s.ambience);
    }
  }
  /** Must be called from a user gesture (a click on the settings toggle). */
  userStart() {
    if (!this.ensure()) return;
    if (this.settings.musicOn && !this.settings.muted) this.startMusic();
    if (this.settings.ambience !== 'none' && !this.settings.muted) this.setAmbience(this.settings.ambience);
  }
  private note(freq: number, start: number, dur: number, type: OscillatorType, vol: number, dest: AudioNode) {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, start); g.gain.linearRampToValueAtTime(vol, start + Math.min(0.4, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g); g.connect(dest); o.start(start); o.stop(start + dur + 0.05);
  }
  startMusic() {
    const ctx = this.ensure();
    if (!ctx || this.musicTimer !== null || !this.musicGain) return;
    const scale = [220, 246.94, 261.63, 293.66, 329.63, 392, 440, 493.88]; // A minor / Dorian feel
    const chords = [[0, 2, 4], [3, 5, 7], [2, 4, 6], [0, 2, 5]];
    let step = 0;
    const play = () => {
      if (!this.ctx || !this.musicGain) return;
      const t = this.ctx.currentTime + 0.05;
      const ch = chords[step % chords.length];
      for (const i of ch) this.note(scale[i] / 2, t, 7.5, 'sine', 0.22, this.musicGain);
      // slow melody
      const n = 2 + Math.floor(Math.random() * 3);
      for (let k = 0; k < n; k++) this.note(scale[Math.floor(Math.random() * scale.length)] * 2, t + 0.8 + k * 1.6 + Math.random() * 0.4, 2.4, 'triangle', 0.08, this.musicGain);
      step++;
    };
    play();
    this.musicTimer = window.setInterval(play, 7000);
  }
  stopMusic() { if (this.musicTimer !== null) { window.clearInterval(this.musicTimer); this.musicTimer = null; } }
  setAmbience(kind: string) {
    const ctx = this.ctx;
    if (!ctx || !this.ambGain) return;
    if (kind === this.ambKind && this.ambNodes.length) return;
    for (const n of this.ambNodes) { try { (n as AudioScheduledSourceNode).stop?.(); } catch { /* ignore */ } n.disconnect(); }
    this.ambNodes = [];
    this.ambKind = kind;
    if (kind === 'none') return;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = kind === 'wind' ? 500 : 900;
    const lfo = ctx.createOscillator(); lfo.frequency.value = kind === 'wind' ? 0.12 : 0.3;
    const lg = ctx.createGain(); lg.gain.value = kind === 'wind' ? 250 : 200; lfo.connect(lg); lg.connect(f.frequency);
    src.connect(f); f.connect(this.ambGain); src.start(); lfo.start();
    this.ambNodes.push(src, f, lfo, lg);
  }
  sfx(kind: 'click' | 'event' | 'magic' | 'success' | 'fail' | 'death' | 'coin' | 'page') {
    if (this.settings.muted) return;
    const ctx = this.ensure();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    const d = this.sfxGain;
    switch (kind) {
      case 'click': this.note(660, t, 0.08, 'square', 0.15, d); break;
      case 'page': this.note(330, t, 0.1, 'triangle', 0.2, d); this.note(440, t + 0.05, 0.1, 'triangle', 0.15, d); break;
      case 'event': [523, 659, 784].forEach((f, i) => this.note(f, t + i * 0.12, 0.7, 'sine', 0.3, d)); break;
      case 'magic': [440, 554, 659, 880, 1109].forEach((f, i) => this.note(f, t + i * 0.07, 0.6, 'triangle', 0.18, d)); break;
      case 'success': [392, 494, 587].forEach((f, i) => this.note(f, t + i * 0.09, 0.4, 'triangle', 0.25, d)); break;
      case 'fail': [300, 250].forEach((f, i) => this.note(f, t + i * 0.15, 0.4, 'sawtooth', 0.12, d)); break;
      case 'coin': this.note(1200, t, 0.1, 'square', 0.1, d); this.note(1600, t + 0.06, 0.15, 'square', 0.1, d); break;
      case 'death': [196, 165, 131].forEach((f, i) => this.note(f, t + i * 0.5, 1.6, 'sine', 0.35, d)); break;
    }
  }
}
export const audio = new AudioEngine();
