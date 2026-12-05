import { useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { BOARD_SIZE, cellName, sameCell, wallRefusal } from "@obelisk/engine";
import type { Cell, WallAnchor } from "@obelisk/engine";
import { BoardView } from "./BoardView";
import type { BoardState } from "./BoardView";
import { themes } from "../theme/palettes";
import { useTheme } from "../theme/preference";
import { hitBoard, orientPoint } from "./geometry";

const ARROW: Record<string, readonly [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

type Props = Omit<BoardState, "palette"> & {
  onMove: (to: Cell) => void;
  onWall: (where: WallAnchor) => void;
  onRotate: () => void;
  onCancel: () => void;
};

export function BoardCanvas(props: Props) {
  const palette = useTheme((state) => themes[state.themeId].board);
  const { game, steps, selected, axis, pendingWall, race, previewRoute, dragging, flipped, moveDots } = props;
  const mount = useRef<HTMLDivElement>(null);
  const view = useRef<BoardView | null>(null);
  const pointer = useRef<number | null>(null);
  const [target, setTarget] = useState<Cell | null>(null);
  const [keyboard, setKeyboard] = useState<Cell | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");

  useLayoutEffect(() => {
    const container = mount.current;
    if (!container) return;
    const board = new BoardView(container);
    view.current = board;
    void board.start().then(
      () => {
        if (view.current === board) setStatus("ready");
      },
      () => {
        if (view.current === board) setStatus("failed");
      },
    );
    return () => {
      view.current = null;
      board.destroy();
    };
  }, []);

  useLayoutEffect(() => {
    view.current?.update(
      { game, steps, selected, axis, pendingWall, race, previewRoute, dragging, palette, flipped, moveDots },
      pendingWall ?? target ?? keyboard,
    );
  }, [
    game,
    steps,
    selected,
    axis,
    pendingWall,
    race,
    previewRoute,
    dragging,
    palette,
    flipped,
    moveDots,
    target,
    keyboard,
  ]);

  useLayoutEffect(() => {
    setKeyboard(null);
  }, [props.flipped, props.game.turn]);

  function hit(event: PointerEvent<HTMLDivElement>): Cell | null {
    const box = event.currentTarget.getBoundingClientRect();
    const { x, y } = orientPoint(box, event.clientX, event.clientY, props.flipped);
    return hitBoard(box, x, y, props.selected !== null);
  }

  function confirm(at: Cell) {
    if (props.selected) props.onWall({ ...at, axis: props.axis });
    else if (!sameCell(at, props.game.players[props.game.turn].at)) props.onMove(at);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (status !== "ready" || props.game.result) return;
    const start = keyboard ?? props.game.players[props.game.turn].at;
    const maximum = BOARD_SIZE - (props.selected ? 2 : 1);
    const clamp = (index: number) => Math.max(0, Math.min(maximum, index));
    if (event.key in ARROW) {
      event.preventDefault();
      const [dr, dc] = ARROW[event.key];
      const direction = props.flipped ? -1 : 1;
      setTarget(null);
      setKeyboard({ row: clamp(start.row + dr * direction), col: clamp(start.col + dc * direction) });
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      confirm({ row: clamp(start.row), col: clamp(start.col) });
    } else if (event.key.toLowerCase() === "r") {
      props.onRotate();
    } else if (event.key === "Escape") {
      props.onCancel();
    }
  }

  return (
    <div
      className="board-viewport"
      data-ready={status === "ready"}
      data-flipped={props.flipped}
      ref={mount}
      tabIndex={0}
      role="group"
      aria-label={props.game.ruleSet === "classic" ? "Classic game board" : "Arsenal game board"}
      aria-describedby="board-help board-cursor"
      onKeyDown={onKeyDown}
      onFocus={(event) => {
        if (event.currentTarget.matches(":focus-visible")) {
          const at = props.game.players[props.game.turn].at;
          setKeyboard(
            props.selected
              ? { row: Math.min(BOARD_SIZE - 2, at.row), col: Math.min(BOARD_SIZE - 2, at.col) }
              : at,
          );
        }
      }}
      onBlur={() => setKeyboard(null)}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0 || status !== "ready" || props.game.result) return;
        const at = hit(event);
        if (!at) return;
        pointer.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        setKeyboard(null);
        setTarget(at);
      }}
      onPointerUp={(event) => {
        if (pointer.current !== event.pointerId) return;
        const at = hit(event);
        pointer.current = null;
        if (at) confirm(at);
        setTarget(null);
      }}
      onPointerCancel={() => {
        pointer.current = null;
        setTarget(null);
      }}
      onPointerLeave={() => {
        if (pointer.current === null) setTarget(null);
      }}
      onLostPointerCapture={() => {
        pointer.current = null;
        setTarget(null);
      }}
    >
      {status === "loading" && <p className="board-placeholder">Preparing the board…</p>}
      {status === "failed" && (
        <p className="board-placeholder" role="alert">
          The board could not start. Reload in a browser with WebGL enabled.
        </p>
      )}
      <span id="board-cursor" className="sr-only" role="status">
        {keyboard &&
          (props.selected
            ? `${props.axis} wall at ${cellName(keyboard)}. ${wallRefusal(props.game, { ...keyboard, axis: props.axis }, props.selected) === null ? "Available." : "Unavailable."}`
            : `${cellName(keyboard)}. ${props.steps.some((cell) => sameCell(cell, keyboard)) ? "Available move." : ""}`)}
      </span>
    </div>
  );
}
