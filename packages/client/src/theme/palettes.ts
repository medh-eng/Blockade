const obsidianBoard = {
  bg: 0x0c1013,
  text: 0xedf0ea,
  slab: 0x111b1f,
  groove: 0x0a1114,
  grooveEdge: 0x314044,
  goalEmber: 0x47362a,
  goalTide: 0x29443f,
  cellB: 0x253237,
  cellA: 0x28363a,
  cellLip: 0x05090b,
  white: 0xffffff,
  grooveGlow: 0xc3d9d7,
  shadow: 0x000000,
  emberDark: 0x9b4c2e,
  emberFacet: 0xc8703e,
  emberLight: 0xffd398,
  tideDark: 0x2a827a,
  tideLight: 0xb0f8e8,
  tideFacet: 0x4bae9f,
  lockedGate: 0x251b1b,
  marker: 0xfbffef,
  danger: 0xec747b,
  textQuiet: 0xa2b1b2,
  label: 0x92a3a4,
  sides: [0xf5ac63, 0x78e1ce],
  grooveGlowAlpha: 0.11,
} as const;

export type BoardPalette = {
  readonly [Key in keyof typeof obsidianBoard]: Key extends "sides" ? readonly [number, number] : number;
} & { readonly bevelStrength: number };

type UiPalette = {
  surface: string;
  control: string;
  highlight: string;
  line: string;
  amberText: string;
  mintText: string;
  primaryInk: string;
  halo: string;
  shade: string;
  boardFrame: string;
  detourGreen: string;
  detourGold: string;
};

export type ThemeId = "obsidian" | "sandstone";
export type Theme = {
  id: ThemeId;
  name: string;
  scheme: "dark" | "light";
  board: BoardPalette;
  ui: UiPalette;
};

export const obsidian: Theme = {
  id: "obsidian",
  name: "Obsidian",
  scheme: "dark",
  board: { ...obsidianBoard, bevelStrength: 0.058 },
  ui: {
    surface: "#131a1e",
    control: "#1b2529",
    highlight: "#edf0ea",
    line: "#29373b",
    amberText: "#f5ac63",
    mintText: "#78e1ce",
    primaryInk: "#172020",
    halo: "#19292d",
    shade: "#000a",
    boardFrame: "#324249",
    detourGreen: "#91e2a7",
    detourGold: "#ffd398",
  },
};

export const sandstone: Theme = {
  id: "sandstone",
  name: "Sandstone",
  scheme: "light",
  board: {
    bg: 0xefe6d6,
    text: 0x2a2118,
    slab: 0xdccbb0,
    groove: 0xc5b195,
    grooveEdge: 0xa58d72,
    goalEmber: 0xe9c9ac,
    goalTide: 0xc4d5c5,
    cellA: 0xeadfcb,
    cellB: 0xe5d8c1,
    cellLip: 0xb8a283,
    white: 0xffffff,
    grooveGlow: 0xfffaf0,
    shadow: 0x543921,
    emberDark: 0x863616,
    emberFacet: 0xa8441b,
    emberLight: 0xffb975,
    tideDark: 0x114c48,
    tideLight: 0x99d7c7,
    tideFacet: 0x286e64,
    lockedGate: 0x2a2118,
    marker: 0xfffbf1,
    danger: 0xc0392b,
    textQuiet: 0x6d604f,
    label: 0x584638,
    sides: [0xd9622b, 0x1f8a7a],
    grooveGlowAlpha: 0.42,
    bevelStrength: 0.38,
  },
  ui: {
    surface: "#f8f0e2",
    control: "#f1e5d2",
    highlight: "#57402b",
    line: "#c6af91",
    amberText: "#87350e",
    mintText: "#155d52",
    primaryInk: "#26140b",
    halo: "#edddc3",
    shade: "#3e2c20a6",
    boardFrame: "#a58c6d",
    detourGreen: "#285b35",
    detourGold: "#75450c",
  },
};

export const themes = { obsidian, sandstone };

const hex = (color: number) => `#${color.toString(16).padStart(6, "0")}`;

export function cssPalette({ board, ui }: Theme) {
  return {
    bg: hex(board.bg),
    text: hex(board.text),
    danger: hex(board.danger),
    surface: ui.surface,
    control: ui.control,
    highlight: ui.highlight,
    line: ui.line,
    quiet: hex(board.textQuiet),
    mint: hex(board.sides[1]),
    amber: hex(board.sides[0]),
    "mint-text": ui.mintText,
    "amber-text": ui.amberText,
    "dark-ink": ui.primaryInk,
    halo: ui.halo,
    shade: ui.shade,
    clear: "transparent",
    "board-frame": ui.boardFrame,
    "detour-green": ui.detourGreen,
    "detour-gold": ui.detourGold,
    "brand-copper": hex(board.emberDark),
    "brand-mid": hex(board.emberFacet),
    "brand-light": hex(board.emberLight),
    "brand-amber": hex(board.sides[0]),
  };
}
