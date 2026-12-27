import * as THREE from 'three';

/**
 * Procedural Spatial Dhaka Audio Engine using pure Web Audio API.
 * Synthesizes Kakrail road traffic, occasional rickshaw bells, Dhaka birds,
 * classroom ceiling-fan hum, fountain water splash, monsoon rain, and the school period bell.
 */
export class DhakaAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private trafficGain: GainNode | null = null;
  private fountainGain: GainNode | null = null;
  private fanGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private muted = false;
  private started = false;
  private nextEventTime = 0;

  public start(): void {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.started = true;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.72;
    this.masterGain.connect(this.ctx.destination);

    // Create reusable 3-second noise buffer
    const len = this.ctx.sampleRate * 3;
    const noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.04 * white) / 1.04;
      data[i] = lastOut * 2.4;
    }

    // 1. Kakrail Road Ambient Traffic Rumble
    const trafficSrc = this.ctx.createBufferSource();
    trafficSrc.buffer = noiseBuf;
    trafficSrc.loop = true;
    const trafficFilter = this.ctx.createBiquadFilter();
    trafficFilter.type = 'lowpass';
    trafficFilter.frequency.value = 320;
    this.trafficGain = this.ctx.createGain();
    this.trafficGain.gain.value = 0.08;
    trafficSrc.connect(trafficFilter);
    trafficFilter.connect(this.trafficGain);
    this.trafficGain.connect(this.masterGain);
    trafficSrc.start();

    // 2. Inner Fountain Garden Water Splash
    const fountainSrc = this.ctx.createBufferSource();
    fountainSrc.buffer = noiseBuf;
    fountainSrc.loop = true;
    const fFilter = this.ctx.createBiquadFilter();
    fFilter.type = 'bandpass';
    fFilter.frequency.value = 1450;
    fFilter.Q.value = 0.9;
    this.fountainGain = this.ctx.createGain();
    this.fountainGain.gain.value = 0.0;
    fountainSrc.connect(fFilter);
    fFilter.connect(this.fountainGain);
    this.fountainGain.connect(this.masterGain);
    fountainSrc.start();

    // 3. Classroom Ceiling Fan Soft Whir
    const fanOsc = this.ctx.createOscillator();
    fanOsc.type = 'triangle';
    fanOsc.frequency.value = 64;
    const fanFilt = this.ctx.createBiquadFilter();
    fanFilt.type = 'lowpass';
    fanFilt.frequency.value = 160;
    this.fanGain = this.ctx.createGain();
    this.fanGain.gain.value = 0.0;
    fanOsc.connect(fanFilt);
    fanFilt.connect(this.fanGain);
    this.fanGain.connect(this.masterGain);
    fanOsc.start();

    // 4. Monsoon Rain Bed
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = noiseBuf;
    rainSrc.loop = true;
    const rFilter = this.ctx.createBiquadFilter();
    rFilter.type = 'bandpass';
    rFilter.frequency.value = 2100;
    rFilter.Q.value = 0.55;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.0;
    rainSrc.connect(rFilter);
    rFilter.connect(this.rainGain);
    this.rainGain.connect(this.masterGain);
    rainSrc.start();

    this.nextEventTime = this.ctx.currentTime + 2.5;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.08);
    }
    return this.muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  /**
   * Classic Willes Little Flower School Period Bell Chime!
   */
  public ringSchoolBell(): void {
    this.start();
    if (!this.ctx || !this.masterGain || this.muted) return;

    const now = this.ctx.currentTime;
    const strikes = [0, 0.42, 0.84, 1.38];
    const partials = [784, 1568, 2110, 2945];

    for (const offset of strikes) {
      for (let i = 0; i < partials.length; i++) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(partials[i], now + offset);
        const amp = 0.14 / (i + 1);
        g.gain.setValueAtTime(0.0001, now + offset);
        g.gain.exponentialRampToValueAtTime(amp, now + offset + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.85);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now + offset);
        osc.stop(now + offset + 0.9);
      }
    }
  }

  private playRickshawBell(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    for (const off of [0, 0.14]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2480, now + off);
      g.gain.setValueAtTime(0.0001, now + off);
      g.gain.exponentialRampToValueAtTime(0.045, now + off + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + off + 0.22);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + off);
      osc.stop(now + off + 0.25);
    }
  }

  private playDhakaBird(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    const baseF = 1650 + Math.random() * 750;
    osc.frequency.setValueAtTime(baseF, now);
    osc.frequency.exponentialRampToValueAtTime(baseF * 1.32, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(baseF * 0.9, now + 0.18);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.025, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  /**
   * Updates spatial audio mix every frame based on where the player is in the 1:1 campus!
   */
  public update(playerPos: THREE.Vector3, fountainOrigin: THREE.Vector3, isMonsoon: boolean, inClassroom: boolean): void {
    if (!this.ctx || this.muted || !this.started) return;
    const now = this.ctx.currentTime;

    // Traffic gets stronger near Kakrail Road (z ≈ 55) and softer deep inside campus / classrooms
    const roadDist = Math.abs(playerPos.z - 56);
    const trafficTarget = THREE.MathUtils.clamp(0.16 - roadDist * 0.0022, 0.025, 0.16) * (inClassroom ? 0.35 : 1.0);
    this.trafficGain?.gain.setTargetAtTime(trafficTarget, now, 0.15);

    // Fountain splash fades in within 18m of Willes Fountain
    const fDist = playerPos.distanceTo(fountainOrigin);
    const fTarget = fDist < 18 ? THREE.MathUtils.clamp((1 - fDist / 18) * 0.11, 0, 0.11) : 0;
    this.fountainGain?.gain.setTargetAtTime(fTarget, now, 0.15);

    // Classroom ceiling fan soft hum
    this.fanGain?.gain.setTargetAtTime(inClassroom ? 0.055 : 0.0, now, 0.2);

    // Monsoon rain volume
    this.rainGain?.gain.setTargetAtTime(isMonsoon ? (inClassroom ? 0.045 : 0.13) : 0.0, now, 0.25);

    // Occasional lively Dhaka sound accents (rickshaw bell near road, birds in courtyard/garden)
    if (now > this.nextEventTime) {
      this.nextEventTime = now + 4.5 + Math.random() * 6.5;
      if (roadDist < 24 && Math.random() < 0.65) {
        this.playRickshawBell();
      } else if (!inClassroom && !isMonsoon) {
        this.playDhakaBird();
      }
    }
  }
}
