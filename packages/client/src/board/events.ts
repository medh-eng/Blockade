export type BoardEvent = { type: "grooveTick" | "wallPick" | "invalid" };
export const boardEvents = new EventTarget();

export function emitBoardEvent(event: BoardEvent) {
  boardEvents.dispatchEvent(new CustomEvent(event.type, { detail: event }));
}
