import { SoundscapeType } from '../types';

class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeInterval: number | null = null;
  private currentType: SoundscapeType = 'none';
  private volume = 0.45;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setVolume(nextVolume: number): void {
    this.volume = Math.max(0, Math.min(1, nextVolume));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }
  }

  public stop(): void {
    if (this.activeInterval !== null) {
      window.clearInterval(this.activeInterval);
      this.activeInterval = null;
    }
    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
          (node as AudioScheduledSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already stopped nodes
      }
    }
    this.activeNodes = [];
    this.masterGain = null;
    this.currentType = 'none';
  }

  public start(type: SoundscapeType, volume?: number): void {
    if (typeof volume === 'number') {
      this.volume = Math.max(0, Math.min(1, volume));
    }
    if (type === 'none') {
      this.stop();
      return;
    }
    if (this.currentType === type && this.activeNodes.length > 0) {
      this.setVolume(this.volume);
      return;
    }

    this.stop();
    const ctx = this.ensureContext();
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(Math.max(0.01, this.volume), ctx.currentTime + 0.6);
    master.connect(ctx.destination);
    this.masterGain = master;
    this.currentType = type;

    if (type === 'brown_noise') {
      this.buildNoiseStream(ctx, master, 'brown', 320, 0.55);
    } else if (type === 'library') {
      this.buildNoiseStream(ctx, master, 'pink', 950, 0.25);
    } else if (type === 'rain') {
      this.buildRainStream(ctx, master);
    } else if (type === 'binaural') {
      this.buildBinauralAlpha(ctx, master);
    }
  }

  private createNoiseBuffer(ctx: AudioContext, kind: 'pink' | 'brown'): AudioBuffer {
    const bufferSize = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (kind === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.2;
      }
    } else {
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  private buildNoiseStream(
    ctx: AudioContext,
    destination: GainNode,
    kind: 'pink' | 'brown',
    cutoffHz: number,
    gainScale: number,
  ): void {
    const source = ctx.createBufferSource();
    source.buffer = this.createNoiseBuffer(ctx, kind);
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoffHz;

    const layerGain = ctx.createGain();
    layerGain.gain.value = gainScale;

    source.connect(filter);
    filter.connect(layerGain);
    layerGain.connect(destination);
    source.start();

    this.activeNodes.push(source, filter, layerGain);
  }

  private buildRainStream(ctx: AudioContext, destination: GainNode): void {
    const source = ctx.createBufferSource();
    source.buffer = this.createNoiseBuffer(ctx, 'pink');
    source.loop = true;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 1100;
    bandpass.Q.value = 0.65;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.14;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 260;

    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.42;

    lfo.connect(lfoGain);
    lfoGain.connect(bandpass.frequency);

    source.connect(bandpass);
    bandpass.connect(rainGain);
    rainGain.connect(destination);

    source.start();
    lfo.start();
    this.activeNodes.push(source, bandpass, lfo, lfoGain, rainGain);
  }

  private buildBinauralAlpha(ctx: AudioContext, destination: GainNode): void {
    const leftOsc = ctx.createOscillator();
    const rightOsc = ctx.createOscillator();
    leftOsc.type = 'sine';
    rightOsc.type = 'sine';
    leftOsc.frequency.value = 174;
    rightOsc.frequency.value = 184; // 10 Hz Alpha difference

    const leftPan = ctx.createStereoPanner();
    const rightPan = ctx.createStereoPanner();
    leftPan.pan.value = -0.8;
    rightPan.pan.value = 0.8;

    const toneGain = ctx.createGain();
    toneGain.gain.value = 0.14;

    leftOsc.connect(leftPan);
    rightOsc.connect(rightPan);
    leftPan.connect(toneGain);
    rightPan.connect(toneGain);
    toneGain.connect(destination);

    leftOsc.start();
    rightOsc.start();

    this.activeNodes.push(leftOsc, rightOsc, leftPan, rightPan, toneGain);
    this.buildNoiseStream(ctx, destination, 'brown', 220, 0.18);
  }

  public playCompletionChime(): void {
    try {
      const ctx = this.ensureContext();
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = ctx.currentTime + idx * 0.14;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.18, start + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.85);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.9);
      });
    } catch {
      // Ignore audio errors if blocked by browser policy
    }
  }
}

export const soundEngine = new AmbientSoundEngine();
