import { midiToFrequency, type ReedId } from './harmoniumTheory';

export interface HarmoniumEngineSettings {
  reeds: Record<ReedId, boolean>;
  masterVolume: number; // 0..1
  reverbMix: number; // 0..1
  pumpIntensity: number; // 0.25..1.5
  autoAir: boolean; // Auto-supply airflow when pressing keys (beginner mode)
  droneEnabled: boolean;
  droneVolume: number; // 0..1
  tonicMidi: number; // e.g. 60 for C4
}

interface ActiveVoice {
  midi: number;
  oscs: OscillatorNode[];
  gains: GainNode[];
  voiceGain: GainNode;
  released: boolean;
}

/**
 * Authentic free-reed South Asian harmonium synthesizer using the Web Audio API.
 * Lazily initializes on first user interaction — zero impact on the rest of the website.
 */
export class HarmoniumAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private airGain: GainNode | null = null;
  private dryGain: GainNode | null = null;
  private wetGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private bodyFilter: BiquadFilterNode | null = null;
  private reedPresence: BiquadFilterNode | null = null;
  private bassWave: PeriodicWave | null = null;
  private maleWave: PeriodicWave | null = null;
  private femaleWave: PeriodicWave | null = null;
  private voices = new Map<number, ActiveVoice>();
  private droneNodes: { oscs: OscillatorNode[]; gain: GainNode } | null = null;
  private airLevel = 0.85;
  private airLoopTimer: number | null = null;
  private onAirChange: ((level: number) => void) | null = null;
  private settings: HarmoniumEngineSettings = {
    reeds: { bass: false, male: true, female: true },
    masterVolume: 0.78,
    reverbMix: 0.28,
    pumpIntensity: 1.0,
    autoAir: true,
    droneEnabled: false,
    droneVolume: 0.22,
    tonicMidi: 60,
  };

  constructor(onAirChange?: (level: number) => void) {
    this.onAirChange = onAirChange || null;
  }

  public getAirLevel(): number {
    return this.airLevel;
  }

  public getSettings(): HarmoniumEngineSettings {
    return { ...this.settings, reeds: { ...this.settings.reeds } };
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx({ latencyHint: 'interactive' });
      this.setupGraph(this.ctx);
      this.createReedWaves(this.ctx);
      this.startAirLoop();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): boolean {
    const ctx = this.ensureContext();
    return Boolean(ctx);
  }

  private setupGraph(ctx: AudioContext) {
    const masterGain = ctx.createGain();
    masterGain.gain.value = this.settings.masterVolume * 0.42;

    const airGain = ctx.createGain();
    airGain.gain.value = this.settings.autoAir ? 0.9 : this.airLevel;

    // Wooden harmonium chamber resonance + brass reed body
    const bodyFilter = ctx.createBiquadFilter();
    bodyFilter.type = 'lowpass';
    bodyFilter.frequency.value = 2250;
    bodyFilter.Q.value = 1.1;

    const warmth = ctx.createBiquadFilter();
    warmth.type = 'peaking';
    warmth.frequency.value = 460;
    warmth.Q.value = 1.2;
    warmth.gain.value = 3.2;

    const reedPresence = ctx.createBiquadFilter();
    reedPresence.type = 'peaking';
    reedPresence.frequency.value = 1320;
    reedPresence.Q.value = 1.8;
    reedPresence.gain.value = 2.4;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 3.5;
    compressor.attack.value = 0.015;
    compressor.release.value = 0.14;

    const dryGain = ctx.createGain();
    const wetGain = ctx.createGain();
    dryGain.gain.value = 1 - this.settings.reverbMix * 0.45;
    wetGain.gain.value = this.settings.reverbMix * 0.65;

    const reverbNode = ctx.createConvolver();
    reverbNode.buffer = this.buildRoomImpulse(ctx, 1.9, 2.6);

    airGain.connect(warmth);
    warmth.connect(reedPresence);
    reedPresence.connect(bodyFilter);
    bodyFilter.connect(dryGain);
    bodyFilter.connect(reverbNode);
    reverbNode.connect(wetGain);
    dryGain.connect(compressor);
    wetGain.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    this.masterGain = masterGain;
    this.airGain = airGain;
    this.bodyFilter = bodyFilter;
    this.reedPresence = reedPresence;
    this.dryGain = dryGain;
    this.wetGain = wetGain;
    this.reverbNode = reverbNode;
  }

  private buildRoomImpulse(ctx: AudioContext, durationSec: number, decay: number): AudioBuffer {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * durationSec);
    const buffer = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        // Slightly warm noise tail for wooden room feel
        const n = Math.random() * 2 - 1;
        data[i] = n * env * (i < rate * 0.012 ? i / (rate * 0.012) : 1);
      }
    }
    return buffer;
  }

  /**
   * Builds PeriodicWaves approximating real brass free-reed harmonium harmonics:
   * - Bass (Khara): thick woody lower harmonics
   * - Male (Mid): balanced singing brass reed
   * - Female (High): clear sweet nasal upper reed
   */
  private createReedWaves(ctx: AudioContext) {
    const makeWave = (amps: number[]) => {
      const real = new Float32Array(amps.length + 1);
      const imag = new Float32Array(amps.length + 1);
      for (let i = 0; i < amps.length; i++) {
        imag[i + 1] = amps[i];
      }
      return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
    };

    this.bassWave = makeWave([1.0, 0.72, 0.56, 0.34, 0.28, 0.16, 0.11, 0.07, 0.04]);
    this.maleWave = makeWave([1.0, 0.62, 0.48, 0.30, 0.22, 0.14, 0.09, 0.06, 0.035]);
    this.femaleWave = makeWave([1.0, 0.45, 0.38, 0.18, 0.12, 0.08, 0.05]);
  }

  private startAirLoop() {
    if (this.airLoopTimer !== null || typeof window === 'undefined') return;
    let lastTs = performance.now();
    this.airLoopTimer = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;

      const activeCount = this.voices.size;
      if (this.settings.autoAir) {
        const target = activeCount > 0 || this.settings.droneEnabled ? Math.min(1, 0.76 + 0.16 * this.settings.pumpIntensity) : 0.72;
        this.airLevel += (target - this.airLevel) * Math.min(1, dt * 4.5);
      } else {
        // Authentic bellows decay: faster leak when more reeds draw air
        const leakRate = 0.06 + activeCount * 0.12 + (this.settings.droneEnabled ? 0.07 : 0);
        this.airLevel = Math.max(0, this.airLevel - leakRate * dt);
      }

      this.applyAirModulation();
      if (this.onAirChange) {
        this.onAirChange(this.airLevel);
      }
    }, 45);
  }

  private applyAirModulation() {
    if (!this.ctx || !this.airGain || !this.bodyFilter || !this.reedPresence) return;
    const now = this.ctx.currentTime;
    const effective = Math.min(1.15, this.airLevel * (0.65 + 0.35 * this.settings.pumpIntensity));
    this.airGain.gain.setTargetAtTime(Math.max(0.0, effective), now, 0.035);
    // Brighter brass harmonics when air pressure increases
    const cutoff = 1150 + Math.min(1, this.airLevel) * 1900;
    this.bodyFilter.frequency.setTargetAtTime(cutoff, now, 0.05);
    this.reedPresence.gain.setTargetAtTime(1.2 + Math.min(1, this.airLevel) * 2.5, now, 0.05);
  }

  /**
   * Simulates pressing/pumping the harmonium bellows.
   * Boosts airflow pressure and immediately breathes into held notes.
   */
  public pump(amount = 0.36) {
    this.ensureContext();
    const boost = amount * (0.65 + 0.45 * this.settings.pumpIntensity);
    this.airLevel = Math.min(1.0, this.airLevel + boost);
    this.applyAirModulation();
    if (this.onAirChange) {
      this.onAirChange(this.airLevel);
    }
  }

  public setAirLevelDirect(level: number) {
    this.ensureContext();
    this.airLevel = Math.max(0, Math.min(1, level));
    this.applyAirModulation();
    if (this.onAirChange) {
      this.onAirChange(this.airLevel);
    }
  }

  public updateSettings(partial: Partial<HarmoniumEngineSettings>) {
    const prevTonic = this.settings.tonicMidi;
    const prevDrone = this.settings.droneEnabled;
    this.settings = {
      ...this.settings,
      ...partial,
      reeds: partial.reeds ? { ...partial.reeds } : this.settings.reeds,
    };

    if (this.ctx) {
      const now = this.ctx.currentTime;
      if (this.masterGain) {
        this.masterGain.gain.setTargetAtTime(this.settings.masterVolume * 0.42, now, 0.03);
      }
      if (this.dryGain && this.wetGain) {
        this.dryGain.gain.setTargetAtTime(1 - this.settings.reverbMix * 0.45, now, 0.04);
        this.wetGain.gain.setTargetAtTime(this.settings.reverbMix * 0.65, now, 0.04);
      }
      if (this.settings.droneEnabled !== prevDrone || this.settings.tonicMidi !== prevTonic) {
        this.syncDrone();
      } else if (this.droneNodes) {
        this.droneNodes.gain.gain.setTargetAtTime(this.settings.droneVolume * 0.24, now, 0.06);
      }
    }
  }

  private syncDrone() {
    this.stopDrone();
    if (!this.settings.droneEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.airGain) return;

    const now = ctx.currentTime;
    const droneGain = ctx.createGain();
    droneGain.gain.setValueAtTime(0.0001, now);
    droneGain.gain.exponentialRampToValueAtTime(Math.max(0.001, this.settings.droneVolume * 0.24), now + 0.35);

    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 1150;

    droneGain.connect(droneFilter);
    droneFilter.connect(this.airGain);

    // Warm Sa (lower octave), Pa (fifth below Sa), Sa (fundamental) tanpura-style drone
    const pitches = [
      { midi: this.settings.tonicMidi - 12, detune: -1.5, level: 0.55 },
      { midi: this.settings.tonicMidi - 5, detune: 1.8, level: 0.38 },
      { midi: this.settings.tonicMidi, detune: 0.8, level: 0.32 },
    ];
    const oscs: OscillatorNode[] = [];
    for (const p of pitches) {
      const osc = ctx.createOscillator();
      if (this.bassWave) osc.setPeriodicWave(this.bassWave);
      osc.frequency.value = midiToFrequency(p.midi);
      osc.detune.value = p.detune;
      const g = ctx.createGain();
      g.gain.value = p.level;
      osc.connect(g);
      g.connect(droneGain);
      osc.start(now);
      oscs.push(osc);
    }

    this.droneNodes = { oscs, gain: droneGain };
  }

  private stopDrone() {
    if (!this.droneNodes || !this.ctx) {
      this.droneNodes = null;
      return;
    }
    const { oscs, gain } = this.droneNodes;
    this.droneNodes = null;
    const now = this.ctx.currentTime;
    try {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0.0001, now, 0.08);
      window.setTimeout(() => {
        oscs.forEach((o) => {
          try {
            o.stop();
            o.disconnect();
          } catch {
            // already stopped
          }
        });
        try {
          gain.disconnect();
        } catch {
          // ignore
        }
      }, 420);
    } catch {
      // ignore
    }
  }

  public noteOn(midi: number) {
    const ctx = this.ensureContext();
    if (!ctx || !this.airGain) return;
    if (this.voices.has(midi)) return;

    // Gentle automatic top-up in beginner auto-air mode
    if (this.settings.autoAir && this.airLevel < 0.72) {
      this.airLevel = 0.82;
      this.applyAirModulation();
    }

    const baseFreq = midiToFrequency(midi);
    const now = ctx.currentTime;

    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0.0001, now);
    // Natural harmonium free-reed spin-up attack (~22ms)
    voiceGain.gain.linearRampToValueAtTime(0.32, now + 0.022);
    voiceGain.connect(this.airGain);

    const oscs: OscillatorNode[] = [];
    const gains: GainNode[] = [];

    const addReed = (freq: number, wave: PeriodicWave | null, gainVal: number, detuneCents: number) => {
      const osc = ctx.createOscillator();
      if (wave) osc.setPeriodicWave(wave);
      else osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime(detuneCents, now);
      const g = ctx.createGain();
      g.gain.value = gainVal;
      osc.connect(g);
      g.connect(voiceGain);
      osc.start(now);
      oscs.push(osc);
      gains.push(g);
    };

    const { bass, male, female } = this.settings.reeds;
    const anyReed = bass || male || female;

    if (bass) {
      addReed(baseFreq * 0.5, this.bassWave, 0.58, -1.2);
      addReed(baseFreq * 0.5, this.bassWave, 0.3, 1.4);
    }
    if (male || !anyReed) {
      // Classic beating twin reed pair gives unmistakable harmonium warmth
      addReed(baseFreq, this.maleWave, 0.52, -2.3);
      addReed(baseFreq, this.maleWave, 0.44, 2.3);
    }
    if (female) {
      addReed(baseFreq * 2.0, this.femaleWave, 0.24, -1.8);
      addReed(baseFreq * 2.0, this.femaleWave, 0.2, 1.9);
    }

    this.voices.set(midi, { midi, oscs, gains, voiceGain, released: false });
  }

  public noteOff(midi: number) {
    const voice = this.voices.get(midi);
    if (!voice || voice.released || !this.ctx) return;
    voice.released = true;
    this.voices.delete(midi);

    const now = this.ctx.currentTime;
    try {
      voice.voiceGain.gain.cancelScheduledValues(now);
      voice.voiceGain.gain.setValueAtTime(Math.max(0.0001, voice.voiceGain.gain.value), now);
      // Natural wooden pallet damping (~110ms)
      voice.voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.115);
      window.setTimeout(() => {
        voice.oscs.forEach((o) => {
          try {
            o.stop();
            o.disconnect();
          } catch {
            // ignore
          }
        });
        voice.gains.forEach((g) => {
          try {
            g.disconnect();
          } catch {
            // ignore
          }
        });
        try {
          voice.voiceGain.disconnect();
        } catch {
          // ignore
        }
      }, 150);
    } catch {
      // ignore
    }
  }

  public stopAllNotes() {
    Array.from(this.voices.keys()).forEach((m) => this.noteOff(m));
  }

  public dispose() {
    this.stopAllNotes();
    this.stopDrone();
    if (this.airLoopTimer !== null) {
      window.clearInterval(this.airLoopTimer);
      this.airLoopTimer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.airGain = null;
    this.dryGain = null;
    this.wetGain = null;
    this.reverbNode = null;
    this.bodyFilter = null;
    this.reedPresence = null;
  }
}
