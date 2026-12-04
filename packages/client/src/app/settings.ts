export type Settings = {
  soundOn: boolean;
  musicOn: boolean;
  sfxVolume: number;
  uiVolume: number;
  musicVolume: number;
  hapticsOn: boolean;
  theme: "system" | "obsidian" | "sandstone";
  pathSight: boolean;
  moveDots: boolean;
  confirmPlacement: boolean;
  flipBoard: boolean;
  leftHandedTray: boolean;
  reducedMotion: boolean;
  batterySaver: boolean;
};

export const defaultSettings: Readonly<Settings> = {
  soundOn: true,
  musicOn: true,
  sfxVolume: 1,
  uiVolume: 1,
  musicVolume: 1,
  hapticsOn: true,
  theme: "system",
  pathSight: true,
  moveDots: true,
  confirmPlacement: false,
  flipBoard: false,
  leftHandedTray: false,
  reducedMotion: false,
  batterySaver: false,
};

export const settingsVersion = 2;
export type BooleanSetting = {
  [Key in keyof Settings]: Settings[Key] extends boolean ? Key : never;
}[keyof Settings];
const switches: BooleanSetting[] = [
  "soundOn",
  "musicOn",
  "hapticsOn",
  "pathSight",
  "moveDots",
  "confirmPlacement",
  "flipBoard",
  "leftHandedTray",
  "reducedMotion",
  "batterySaver",
];
const volumes = ["sfxVolume", "uiVolume", "musicVolume"] as const;

function object(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function migrate(value: unknown) {
  const record = object(value);
  if (record.version === settingsVersion) return object(record.settings);
  if (record.version !== undefined && record.version !== 1) return {};
  const values = record.version === 1 ? object(record.settings ?? record) : record;
  return { ...values, soundOn: values.soundOn ?? values.sound, sfxVolume: values.sfxVolume ?? values.volume };
}

export function parseSettings(serialized: string | null, legacyTheme?: string | null): Settings {
  const settings = { ...defaultSettings };
  const saved = migrate(parseJSON(serialized));
  for (const key of switches) {
    if (typeof saved[key] === "boolean") settings[key] = saved[key];
  }
  for (const key of volumes) {
    const value = saved[key];
    if (typeof value === "number" && Number.isFinite(value)) settings[key] = Math.max(0, Math.min(1, value));
  }
  const theme = saved.theme ?? legacyTheme;
  if (theme === "obsidian" || theme === "sandstone" || theme === "system") settings.theme = theme;
  return settings;
}

function parseJSON(serialized: string | null): unknown {
  if (!serialized) return null;
  try {
    return JSON.parse(serialized);
  } catch {
    return null;
  }
}
