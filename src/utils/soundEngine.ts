import type { HealingTrack } from '../types';

class HealingSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeIntervals: number[] = [];
  private isPlaying = false;
  private volume = 0.55;

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public getFrequencyBins(out: Uint8Array): boolean {
    if (!this.analyser || !this.isPlaying) return false;
    this.analyser.getByteFrequencyData(out as Uint8Array<ArrayBuffer>);
    return true;
  }

  public stop() {
    this.isPlaying = false;
    for (const id of this.activeIntervals) {
      window.clearInterval(id);
    }
    this.activeIntervals = [];
    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
          (node as AudioScheduledSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // Already stopped
      }
    }
    this.activeNodes = [];
  }

  private createPinkNoiseBuffer(seconds = 4): AudioBuffer {
    const ctx = this.ctx!;
    const bufferSize = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private startWaterFlow(cutoffHz: number, lfoHz: number, gainLevel: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(5);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cutoffHz;
    filter.Q.value = 0.7;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = lfoHz;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = cutoffHz * 0.32;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const g = ctx.createGain();
    g.gain.value = gainLevel;

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain!);
    src.start();
    lfo.start();
    this.activeNodes.push(src, filter, lfo, lfoGain, g);
  }

  private startPadDrone(freqs: number[], gainLevel: number) {
    const ctx = this.ctx!;
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 720;

      const g = ctx.createGain();
      g.gain.value = gainLevel / freqs.length;

      osc.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain!);
      osc.start();
      this.activeNodes.push(osc, filter, g);
    });
  }

  private playSoftNote(freq: number, duration = 2.6, type: OscillatorType = 'sine', peak = 0.14) {
    if (!this.ctx || !this.masterGain || !this.isPlaying) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(peak, now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  private playBirdChirp() {
    if (!this.ctx || !this.masterGain || !this.isPlaying) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const base = 1950 + Math.random() * 900;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.32, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(base * 0.92, now + 0.22);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.045, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public startPreset(preset: HealingTrack['preset']) {
    this.stop();
    this.ensureContext();
    this.isPlaying = true;

    const pentatonicYaman = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    const softChordNotes = [220.0, 261.63, 329.63, 392.0, 493.88];

    if (preset === 'ganga' || preset === 'waterfall') {
      this.startWaterFlow(preset === 'waterfall' ? 620 : 420, 0.12, preset === 'waterfall' ? 0.55 : 0.45);
      this.startWaterFlow(980, 0.07, 0.2);
      if (preset === 'ganga') {
        this.startPadDrone([130.81, 196.0], 0.16);
        const timer = window.setInterval(() => {
          const note = pentatonicYaman[Math.floor(Math.random() * pentatonicYaman.length)];
          this.playSoftNote(note, 3.2, 'sine', 0.09);
          if (Math.random() > 0.55) this.playBirdChirp();
        }, 2800);
        this.activeIntervals.push(timer);
      }
    } else if (preset === 'forest' || preset === 'morning') {
      this.startWaterFlow(340, 0.08, 0.24);
      this.startPadDrone([174.61, 261.63], 0.12);
      const timer = window.setInterval(() => {
        if (Math.random() > 0.3) this.playBirdChirp();
        if (preset === 'morning') {
          const note = pentatonicYaman[Math.floor(Math.random() * pentatonicYaman.length)];
          this.playSoftNote(note, 2.8, 'triangle', 0.08);
        }
      }, 2100);
      this.activeIntervals.push(timer);
    } else if (preset === 'rain') {
      this.startWaterFlow(1250, 0.05, 0.36);
      this.startWaterFlow(480, 0.09, 0.26);
      this.startPadDrone([146.83, 220.0], 0.11);
    } else if (preset === 'sleep' || preset === 'meditation') {
      this.startPadDrone([110.0, 164.81, 220.0], 0.22);
      this.startWaterFlow(280, 0.04, 0.12);
      const timer = window.setInterval(() => {
        const note = softChordNotes[Math.floor(Math.random() * softChordNotes.length)];
        this.playSoftNote(note, 4.4, 'sine', 0.1);
      }, 3600);
      this.activeIntervals.push(timer);
    } else {
      // piano, flute, focus, breathing, instrumental, melody
      this.startPadDrone([130.81, 196.0], 0.14);
      if (preset === 'breathing') {
        this.startWaterFlow(360, 0.1, 0.18);
      }
      const oscType: OscillatorType = preset === 'flute' ? 'sine' : 'triangle';
      let step = 0;
      const timer = window.setInterval(() => {
        const note = pentatonicYaman[step % pentatonicYaman.length];
        this.playSoftNote(note, 2.7, oscType, 0.12);
        step = (step + Math.floor(Math.random() * 2) + 1) % pentatonicYaman.length;
      }, 1900);
      this.activeIntervals.push(timer);
    }
  }
}

export const soundEngine = new HealingSoundEngine();
