export type Recipe = (context: AudioContext, output: AudioNode, start: number) => number;

function tone(
  context: AudioContext,
  output: AudioNode,
  start: number,
  from: number,
  to: number,
  length: number,
  level: number,
  type: OscillatorType,
) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(level, start + Math.min(0.006, length / 2));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  oscillator.connect(gain).connect(output);
  oscillator.start(start);
  oscillator.stop(start + length);
}

function noise(
  context: AudioContext,
  output: AudioNode,
  start: number,
  length: number,
  frequency: number,
  level: number,
) {
  const buffer = context.createBuffer(1, Math.ceil(length * context.sampleRate), context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = (2 * Math.random() - 1) * (1 - i / samples.length);
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = frequency;
  const gain = context.createGain();
  gain.gain.value = level;
  source.connect(filter).connect(gain).connect(output);
  source.start(start);
}

function footstep(context: AudioContext, output: AudioNode, start: number, pitch: number) {
  tone(context, output, start, 218 * pitch, 124 * pitch, 0.095, 0.27, "triangle");
  tone(context, output, start, 634 * pitch, 375 * pitch, 0.03, 0.12, "sine");
}

const wallDrop: Recipe = (ctx, out, start) => {
  tone(ctx, out, start, 121, 56, 0.16, 0.61, "triangle");
  tone(ctx, out, start + 0.013, 726, 265, 0.054, 0.24, "triangle");
  noise(ctx, out, start + 0.009, 0.03, 1400, 0.22);
  return 0.16;
};

export const synth = {
  step: (ctx, out, start) => {
    footstep(ctx, out, start, 1);
    return 0.095;
  },
  jump: (ctx, out, start) => {
    footstep(ctx, out, start, 2 ** (3 / 12));
    noise(ctx, out, start, 0.04, 3000, 0.15);
    return 0.095;
  },
  wallPick: (ctx, out, start) => {
    noise(ctx, out, start, 0.04, 2000, 0.14);
    return 0.04;
  },
  grooveTick: (ctx, out, start) => {
    tone(ctx, out, start, 1800, 1800, 0.012, 0.07, "sine");
    return 0.012;
  },
  wallDrop,
  detour: (ctx, out, start) => {
    wallDrop(ctx, out, start);
    tone(ctx, out, start + 0.06, 440, 440, 0.5, 0.19, "sine");
    tone(ctx, out, start + 0.06, 659, 659, 0.5, 0.18, "sine");
    tone(ctx, out, start + 0.06, 55, 55, 0.17, 0.31, "sine");
    return 0.56;
  },
  invalid: (ctx, out, start) => {
    tone(ctx, out, start, 110, 83, 0.078, 0.2, "triangle");
    return 0.078;
  },
  phantomExpire: (ctx, out, start) => {
    for (let i = 0; i < 4; i++) {
      const pitch = 2000 + Math.random() * 2000;
      tone(ctx, out, start + i * 0.02, pitch, pitch, 0.07, 0.12, "sine");
    }
    noise(ctx, out, start, 0.15, 3600, 0.18);
    return 0.15;
  },
  gateLock: (ctx, out, start) => {
    tone(ctx, out, start, 90, 90, 0.08, 0.37, "sine");
    tone(ctx, out, start + 0.02, 1200, 1200, 0.09, 0.15, "sine");
    return 0.11;
  },
  turnReady: (ctx, out, start) => {
    tone(ctx, out, start, 880, 880, 0.05, 0.1, "sine");
    tone(ctx, out, start + 0.05, 1175, 1175, 0.06, 0.1, "sine");
    return 0.11;
  },
  clockLow: (ctx, out, start) => {
    tone(ctx, out, start, 1000, 1000, 0.04, 0.1, "sine");
    return 0.04;
  },
  victory: (ctx, out, start) => {
    [261.6, 329.6, 392, 523.3].forEach((hz, i) =>
      tone(ctx, out, start + i * 0.074, hz, hz, 0.5, 0.2, "triangle"),
    );
    return 0.722;
  },
  defeat: (ctx, out, start) => {
    [392, 311, 262].forEach((hz, i) => tone(ctx, out, start + i * 0.13, hz, hz, 0.31, 0.16, "sine"));
    return 0.57;
  },
  uiTap: (ctx, out, start) => {
    noise(ctx, out, start, 0.008, 1600, 0.15);
    return 0.008;
  },
} satisfies Record<string, Recipe>;
