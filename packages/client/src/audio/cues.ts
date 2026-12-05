import { synth } from "./synth.ts";
import type { Recipe } from "./synth.ts";

export type CueName = keyof typeof synth;
export type BusName = "sfx" | "ui" | "music";
type Cue = { synth: Recipe; files: readonly string[]; maxVoices: number; bus: BusName };

function cue(name: CueName, maxVoices = 1, bus: BusName = "sfx"): Cue {
  return {
    synth: synth[name],
    files: [`sfx/${name}.ogg`, `sfx/${name}.mp3`],
    maxVoices,
    bus,
  };
}

export const cues = {
  step: cue("step", 2),
  jump: cue("jump", 2),
  wallPick: cue("wallPick"),
  grooveTick: cue("grooveTick"),
  wallDrop: cue("wallDrop", 2),
  detour: cue("detour"),
  invalid: cue("invalid"),
  phantomExpire: cue("phantomExpire"),
  gateLock: cue("gateLock"),
  turnReady: cue("turnReady"),
  clockLow: cue("clockLow"),
  victory: cue("victory"),
  defeat: cue("defeat"),
  uiTap: cue("uiTap", 2, "ui"),
} satisfies Record<CueName, Cue>;
