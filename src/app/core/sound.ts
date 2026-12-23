import { Injectable, signal } from '@angular/core';

const KEY = 'sound';

/** Dźwięk zaplanowany na chwilę czasu serwera. */
export interface Cue {
  at: number;
  sound: keyof typeof SOUNDS;
  volume: number;
  /** Mnożnik wysokości. */
  pitch?: number;
  /** O ile ms dźwięk może się spóźnić; bez tego spóźniony przepada. */
  grace?: number;
}

/** Każdy dźwięk to uderzenie: tony składowe [Hz, głośność, czas wybrzmiewania w s]. */
const SOUNDS = {
  /** Ballotta wpada do drewnianej urny. */
  knock: [
    [310, 1, 0.05],
    [745, 0.5, 0.025],
    [1630, 0.25, 0.01],
  ],
  /** Arkada mija wskaźnik koła. */
  click: [
    [1250, 1, 0.008],
    [2900, 0.6, 0.004],
  ],
  /** Dzwon z kampanili. */
  bell: [
    [262, 0.6, 1.1],
    [523, 1, 0.8],
    [628, 0.5, 0.6],
    [784, 0.35, 0.5],
    [1047, 0.4, 0.35],
    [1568, 0.2, 0.2],
  ],
} satisfies Record<string, [number, number, number][]>;

/** Dźwięki pokoju. Powstają w przeglądarce, więc nie trzeba pobierać żadnych plików. */
@Injectable({ providedIn: 'root' })
export class Sound {
  readonly muted = signal(stored() === 'off');
  /** Przeglądarka pozwala grać dopiero po kliknięciu lub naciśnięciu klawisza. */
  readonly running = signal(false);

  private context?: AudioContext;
  private readonly buffers = new Map<string, AudioBuffer>();
  private inRoom = false;

  /** Włącza dźwięk na czas pobytu w pokoju. Zwraca funkcję, która go wyłącza. */
  enterRoom(): () => void {
    const unlock = () => this.update();
    this.inRoom = true;
    this.update();
    document.addEventListener('click', unlock);
    document.addEventListener('keydown', unlock);
    return () => {
      document.removeEventListener('click', unlock);
      document.removeEventListener('keydown', unlock);
      this.inRoom = false;
      this.update();
    };
  }

  toggle(): void {
    const muted = !this.muted();
    this.muted.set(muted);
    try {
      localStorage.setItem(KEY, muted ? 'off' : 'on');
    } catch {
      // Bez pamięci przeglądarki wybór obowiązuje do zamknięcia karty.
    }
    this.update();
  }

  /** Planuje dźwięki, których chwila jeszcze nie minęła. Zwraca funkcję, która je przerywa. */
  play(cues: Cue[], now: () => number): () => void {
    const context = this.context;
    if (!context) return () => undefined;
    const out = context.createGain();
    out.connect(context.destination);
    const zero = context.currentTime - (context.outputLatency || 0) - now() / 1000;
    for (const { at, sound, volume, pitch = 1, grace = 0 } of cues) {
      const when = zero + at / 1000;
      if (when + grace / 1000 < context.currentTime) continue;
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = this.bufferOf(context, sound);
      source.playbackRate.value = pitch;
      gain.gain.value = volume;
      source.connect(gain).connect(out);
      source.start(Math.max(when, context.currentTime));
    }
    return () => out.disconnect();
  }

  private update(): void {
    if (this.muted() || !this.inRoom) {
      void this.context?.suspend();
      return;
    }
    if (!this.context) {
      const context = new AudioContext();
      const report = () => this.running.set(context.state === 'running');
      context.addEventListener('statechange', report);
      this.context = context;
      report();
    }
    if (!this.running()) void this.context.resume();
  }

  private bufferOf(context: AudioContext, sound: Cue['sound']): AudioBuffer {
    let buffer = this.buffers.get(sound);
    if (!buffer) {
      const samples = strike(SOUNDS[sound], context.sampleRate);
      buffer = context.createBuffer(1, samples.length, context.sampleRate);
      buffer.copyToChannel(samples, 0);
      this.buffers.set(sound, buffer);
    }
    return buffer;
  }
}

function strike(partials: [number, number, number][], rate: number): Float32Array<ArrayBuffer> {
  const longest = Math.max(...partials.map(([, , decay]) => decay));
  const samples = new Float32Array(Math.ceil(longest * 6 * rate));
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    let sum = 0;
    for (const [hz, gain, decay] of partials)
      sum += gain * Math.sin(2 * Math.PI * hz * t) * Math.exp(-t / decay);
    samples[i] = sum;
    peak = Math.max(peak, Math.abs(sum));
  }
  return samples.map((sample) => sample / peak);
}

function stored(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}
