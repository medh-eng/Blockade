type Cue = "step" | "wall" | "detour" | "invalid" | "victory";

let context: AudioContext | undefined;
let bus: GainNode | undefined;
const masterGain = 0.23;
let soundOn = true;
let volume = 1;

export function configureSound(enabled: boolean, effectsVolume: number) {
  soundOn = enabled;
  volume = effectsVolume;
  if (bus) bus.gain.value = soundOn ? masterGain * volume : 0;
}

export function playCue(cue: Cue) {
  if (!soundOn || volume === 0) return;
  if (typeof window.AudioContext !== "function") return;
  try {
    context ??= new AudioContext();
    if (!bus) {
      bus = context.createGain();
      bus.gain.value = masterGain * volume;
      bus.connect(context.destination);
    }
    if (context.state === "suspended") void context.resume().catch(() => undefined);
  } catch {
    return;
  }

  const ctx = context;
  const output = bus;
  const now = ctx.currentTime;
  const tone = (
    hz: number,
    endHz: number,
    delay: number,
    length: number,
    level: number,
    type: OscillatorType,
  ) => {
    const start = now + delay;
    const osc = ctx.createOscillator();
    const envelope = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, start);
    osc.frequency.exponentialRampToValueAtTime(endHz, start + length);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(level, start + 0.006);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(envelope);
    envelope.connect(output);
    osc.start(start);
    osc.stop(start + length);
  };

  if (cue === "step") {
    tone(218, 124, 0, 0.095, 0.27, "triangle");
    tone(634, 375, 0, 0.03, 0.12, "sine");
  } else if (cue === "wall" || cue === "detour") {
    tone(121, 56, 0, 0.16, 0.61, "triangle");
    tone(726, 265, 0.013, 0.054, 0.24, "triangle");
    if (cue === "detour") {
      tone(440, 435, 0.06, 0.44, 0.19, "sine");
      tone(659, 656, 0.13, 0.53, 0.18, "sine");
    }
  } else if (cue === "victory") {
    [261.6, 329.6, 392, 523.3].forEach((hz, index) => {
      tone(hz, hz, index * 0.074, 0.5, 0.2, "triangle");
    });
  } else {
    tone(110, 83, 0, 0.078, 0.2, "triangle");
  }
}
