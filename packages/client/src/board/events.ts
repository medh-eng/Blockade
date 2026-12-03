export type BoardEvent = { type: "grooveTick" };
export const boardEvents = new EventTarget();

export function emitBoardEvent(event: BoardEvent) {
  boardEvents.dispatchEvent(new CustomEvent(event.type, { detail: event }));
}
