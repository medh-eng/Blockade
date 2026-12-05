import type { Wall } from "@obelisk/engine";

export type BoardEvent =
  { type: "grooveTick" | "wallPick" | "invalid" } | { type: "keyWall"; wall: Wall; detour: number };
export const boardEvents = new EventTarget();

export function emitBoardEvent(event: BoardEvent) {
  boardEvents.dispatchEvent(new CustomEvent(event.type, { detail: event }));
}
