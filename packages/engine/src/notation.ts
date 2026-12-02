import { BOARD_SIZE, inside } from "./geometry.ts";
import type { Action, Cell, WallType } from "./types.ts";

/** Formats a board cell as a lowercase coordinate such as e2. */
export function cellToText(cell: Cell): string {
  return String.fromCharCode(97 + cell.col) + (BOARD_SIZE - cell.row);
}

/** Parses exactly one lowercase coordinate on the nine-by-nine board. */
export function textToCell(text: string): Cell | null {
  if (text.length !== 2 || !/^[a-i][1-9]$/.test(text)) return null;
  return { row: BOARD_SIZE - Number(text[1]), col: text.charCodeAt(0) - 97 };
}

const PREFIX: Record<WallType, string> = { stone: "", phantom: "p", gate: "g" };

/** Formats one engine action using the rules-v1 notation. */
export function actionToText(action: Action): string {
  if (action.type === "pass") return "--";
  if (action.type === "move") return cellToText(action.to);
  const { row, col, axis } = action.wall;
  return PREFIX[action.kind] + cellToText({ row: row + 1, col }) + (axis === "horizontal" ? "h" : "v");
}

/** Parses one engine action. Match-layer results such as resignation are stored separately. */
export function textToAction(text: string): Action | null {
  if (text === "--") return { type: "pass" };
  const to = textToCell(text);
  if (to) return { type: "move", to };
  if (text.length !== 3 && text.length !== 4) return null;
  const match = /^([pg]?)([a-h][1-8])([hv])$/.exec(text);
  if (!match) return null;
  const southwest = textToCell(match[2]);
  if (!southwest) return null;
  const row = southwest.row - 1;
  const col = southwest.col;
  if (!inside({ row, col }, BOARD_SIZE - 1)) return null;
  const kind = match[1] === "p" ? "phantom" : match[1] === "g" ? "gate" : "stone";
  return { type: "wall", kind, wall: { row, col, axis: match[3] === "h" ? "horizontal" : "vertical" } };
}
