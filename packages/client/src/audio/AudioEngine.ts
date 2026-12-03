import { cues } from "./cues.ts";
import type { BusName, CueName } from "./cues.ts";

export type AudioSettings = { soundOn: boolean; sfxVolume: number; uiVolume: number; musicVolume: number };
type Output = {
  context: AudioContext;
  master: GainNode;
  duck: GainNode;
  effects: GainNode;
  buses: Record<BusName, GainNode>;
};

const duckGain = 10 ** (-4 / 20);
const cueNames = Object.keys(cues) as CueName[];

export class AudioEngine {
  private output?: Output;
  private active = true;
  private settings: AudioSettings = { soundOn: true, sfxVolume: 1, uiVolume: 1, musicVolume: 1 };
  private readonly decoded = new Map<CueName, AudioBuffer>();
  private readonly voices = new Map<CueName, number[]>();
  private duckUntil = 0;
  private lastGroove = -Infinity;

  constructor(
    private readonly createContext: () => AudioContext,
    private readonly audioRoot: URL,
    private readonly fetchFile: typeof fetch = (...args) => fetch(...args),
  ) {}

  unlock() {
    if (!this.active) return;
    if (!this.output) {
      try {
        const context = this.createContext();
        const master = context.createGain();
        const duck = context.createGain();
        const buses = { sfx: context.createGain(), ui: context.createGain(), music: context.createGain() };
        const effects = context.createGain();
        buses.sfx.connect(duck).connect(effects).connect(master);
        buses.ui.connect(master);
        buses.music.connect(master);
        master.connect(context.destination);
        this.output = { context, master, duck, effects, buses };
        this.configure(this.settings);
        void this.preload(context);
      } catch {
        return;
      }
    }
    if (this.output.context.state !== "running") void this.output.context.resume().catch(() => undefined);
  }

  configure(settings: AudioSettings) {
    this.settings = settings;
    if (!this.output) return;
    const { master, buses, effects } = this.output;
    master.gain.value = settings.soundOn ? 0.23 : 0;
    effects.gain.value = settings.sfxVolume;
    buses.ui.gain.value = settings.uiVolume;
    buses.music.gain.value = settings.musicVolume;
  }

  setActive(active: boolean) {
    if (active === this.active) return;
    this.active = active;
    const context = this.output?.context;
    if (context) void (active ? context.resume() : context.suspend()).catch(() => undefined);
  }

  play(name: CueName) {
    if (!this.active || !this.settings.soundOn || !this.output) return;
    const { context, buses, duck, effects } = this.output;
    const now = context.currentTime;
    const cue = cues[name];
    if (name === "grooveTick" && now - this.lastGroove < 0.045) return;
    const current = (this.voices.get(name) ?? []).filter((end) => end > now);
    if (current.length >= cue.maxVoices) return;
    const isResult = name === "victory" || name === "defeat";
    const destination = isResult ? effects : buses[cue.bus];
    const file = this.decoded.get(name);
    let duration: number;
    if (file) {
      const source = context.createBufferSource();
      source.buffer = file;
      source.connect(destination);
      source.start(now);
      duration = file.duration;
    } else duration = cue.synth(context, destination, now);
    current.push(now + duration);
    this.voices.set(name, current);
    if (name === "grooveTick") this.lastGroove = now;
    if (isResult) {
      this.duckUntil = Math.max(this.duckUntil, now + duration);
      duck.gain.cancelScheduledValues(now);
      duck.gain.setValueAtTime(duckGain, now);
      duck.gain.setValueAtTime(1, this.duckUntil);
    }
  }

  private async preload(context: AudioContext) {
    await Promise.all(
      cueNames.map(async (name) => {
        for (const file of cues[name].files) {
          try {
            const response = await this.fetchFile(new URL(file, this.audioRoot));
            if (!response.ok || response.headers.get("content-type")?.includes("text/html")) continue;
            const buffer = await context.decodeAudioData(await response.arrayBuffer());
            this.decoded.set(name, buffer);
            return;
          } catch {
            // Try the other encoding before retaining the synthesized recipe.
          }
        }
      }),
    );
  }
}
