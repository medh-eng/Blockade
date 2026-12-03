import type { Cell, Side, Wall } from "@obelisk/engine";

export type BoardEvent =
  | { type: "grooveTick" | "invalid" }
  | { type: "pawnLanded"; side: Side; at: Cell; jump: boolean }
  | { type: "wallPlaced" | "phantomTick" | "phantomExpired" | "gateLocked"; wall: Wall }
  | { type: "keyWall"; wall: Wall; detour: number }
  | { type: "win" | "lose"; side: Side };

export const boardEvents = new EventTarget();

export function emitBoardEvent(event: BoardEvent) {
  boardEvents.dispatchEvent(new CustomEvent(event.type, { detail: event }));
}
