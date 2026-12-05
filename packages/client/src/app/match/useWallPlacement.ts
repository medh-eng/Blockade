import { useRef, useState } from "react";
import type { MouseEvent, PointerEvent } from "react";
import type { Axis, Game, Refusal, WallAnchor, WallPreview, WallType } from "@obelisk/engine";
import { emitBoardEvent } from "../../board/events";
import { orientPoint, SIZE } from "../../board/geometry";
import { motion } from "../../board/motion";
import { groovePoint, nearestGroove, previewSnap, sameGroove } from "../../board/snap";
import { boardMetrics } from "../../theme/tokens";

type Drag = {
  kind: WallType;
  pointer: number;
  game: Game;
  startX: number;
  startY: number;
  clientX: number;
  clientY: number;
  originX: number;
  originY: number;
  moved: boolean;
  last: WallAnchor | null;
  legal: WallAnchor | null;
};
type Ghost = {
  x: number;
  y: number;
  length: number;
  thickness: number;
  axis: Axis;
  legal: boolean;
  wall: WallAnchor | null;
  preview: WallPreview | null;
};

export type WallDraft = { wall: WallAnchor; kind: WallType };

export function useWallPlacement(
  game: Game,
  confirmPlacement: boolean,
  flipped: boolean,
  place: (wall: WallAnchor, kind: WallType) => void,
  initialDraft?: WallDraft,
) {
  const board = useRef<HTMLDivElement>(null);
  const gesture = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const [selected, setSelected] = useState<WallType | null>(initialDraft?.kind ?? null);
  const [axis, setAxis] = useState<Axis>(initialDraft?.wall.axis ?? "horizontal");
  const [pending, setPending] = useState<{ wall: WallAnchor; explicit: boolean; game: Game } | null>(
    initialDraft ? { wall: initialDraft.wall, explicit: false, game } : null,
  );
  const [ghost, setGhost] = useState<Ghost | null>(null);
  const returning = useRef<HTMLSpanElement>(null);
  const [refusal, setRefusal] = useState<{ reason: Refusal; game: Game } | null>(null);

  function clear() {
    setSelected(null);
    setPending(null);
    setGhost(null);
    setRefusal(null);
    gesture.current = null;
  }

  function choose(kind: WallType) {
    setSelected(selected === kind ? null : kind);
    setPending(null);
    setRefusal(null);
  }

  function refuse(reason: Refusal) {
    emitBoardEvent({ type: "invalid" });
    setPending(null);
    setRefusal({ reason, game });
  }

  function commit(wall: WallAnchor, kind: WallType) {
    const { reason } = previewSnap(game, wall, kind);
    if (reason) {
      refuse(reason);
      return;
    }
    clear();
    place(wall, kind);
  }

  function tap(wall: WallAnchor) {
    if (!selected) return;
    const { reason } = previewSnap(game, wall, selected);
    if (reason) {
      refuse(reason);
      return;
    }
    if (pending?.game === game && sameGroove(pending.wall, wall)) commit(wall, selected);
    else {
      setRefusal(null);
      setPending({ wall, explicit: false, game });
    }
  }

  function rotate() {
    const next: Axis = axis === "horizontal" ? "vertical" : "horizontal";
    setAxis(next);
    const drag = gesture.current;
    if (drag?.moved && drag.game === game) showDrag(drag, next);
    if (!pending || !selected || pending.game !== game) return;
    const wall = { ...pending.wall, axis: next };
    const { reason } = previewSnap(game, wall, selected);
    if (reason) refuse(reason);
    else setPending({ ...pending, wall });
  }

  function project(pointAt: { clientX: number; clientY: number }, kind: WallType, axis: Axis) {
    const bounds = board.current?.querySelector('[data-ready="true"]')?.getBoundingClientRect();
    const point = { x: pointAt.clientX, y: pointAt.clientY - boardMetrics.dragLift };
    const wall = bounds ? nearestGroove(bounds, orientPoint(bounds, point.x, point.y, flipped), axis) : null;
    const { reason, preview } = previewSnap(game, wall, kind);
    let position = point;
    if (bounds && wall && !reason) {
      const snapped = groovePoint(bounds, wall);
      position = orientPoint(bounds, snapped.x, snapped.y, flipped);
    }
    const scale = (bounds?.width ?? SIZE) / SIZE;
    return {
      wall,
      reason,
      art: {
        ...position,
        axis,
        legal: !reason,
        wall,
        preview,
        length: (boardMetrics.pitch * 2 - boardMetrics.wallEndGap) * scale,
        thickness: boardMetrics.wallThickness * scale,
      },
    };
  }

  function showDrag(drag: Drag, direction: Axis) {
    const { wall, reason, art } = project(drag, drag.kind, direction);
    if (wall && !sameGroove(drag.last, wall)) emitBoardEvent({ type: "grooveTick" });
    drag.last = wall;
    drag.legal = reason ? null : wall;
    setGhost((previous) =>
      previous?.x === art.x &&
      previous.y === art.y &&
      previous.axis === art.axis &&
      previous.length === art.length &&
      previous.preview === art.preview
        ? previous
        : art,
    );
  }

  function tray(kind: WallType) {
    return {
      onPointerDown(event: PointerEvent<HTMLButtonElement>) {
        if (!event.isPrimary || event.button !== 0) return;
        suppressClick.current = false;
        const bounds = event.currentTarget.getBoundingClientRect();
        gesture.current = {
          kind,
          pointer: event.pointerId,
          game,
          moved: false,
          last: null,
          legal: null,
          startX: event.clientX,
          startY: event.clientY,
          clientX: event.clientX,
          clientY: event.clientY,
          originX: bounds.left + bounds.width / 2,
          originY: bounds.top + bounds.height / 2,
        };
        event.currentTarget.setPointerCapture(event.pointerId);
      },
      onPointerMove(event: PointerEvent<HTMLButtonElement>) {
        const drag = gesture.current;
        if (!drag || drag.pointer !== event.pointerId || drag.game !== game) return;
        if (!drag.moved) {
          if (
            Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < boardMetrics.dragThreshold
          )
            return;
          drag.moved = true;
          emitBoardEvent({ type: "wallPick" });
          setSelected(kind);
          setPending(null);
          setRefusal(null);
        }
        drag.clientX = event.clientX;
        drag.clientY = event.clientY;
        showDrag(drag, axis);
      },
      onPointerUp(event: PointerEvent<HTMLButtonElement>) {
        const drag = gesture.current;
        if (!drag || drag.pointer !== event.pointerId) return;
        if (!drag.moved) {
          gesture.current = null;
          return;
        }
        suppressClick.current = true;
        const { wall, reason, art } = project(event, drag.kind, axis);
        gesture.current = null;
        setGhost(null);
        if (drag.game !== game) return;
        if (wall && !reason && sameGroove(drag.legal, wall)) {
          if (confirmPlacement) setPending({ wall, explicit: true, game });
          else commit(wall, kind);
        } else {
          refuse(reason ?? "bounds");
          const element = returning.current;
          if (!element) return;
          const reduced =
            window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
            board.current?.closest('[data-motion="off"]');
          const translate = (x: number, y: number) =>
            `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${axis === "horizontal" ? 0 : 90}deg)`;
          element.style.width = `${art.length}px`;
          element.style.height = `${art.thickness}px`;
          element.getAnimations().forEach((animation) => animation.cancel());
          element.animate(
            [
              { transform: translate(art.x, art.y), opacity: 1 },
              { transform: translate(drag.originX, drag.originY), opacity: 0 },
            ],
            { duration: motion.invalidMs * (reduced ? motion.reducedFactor : 1) },
          );
        }
      },
      onLostPointerCapture(event: PointerEvent<HTMLButtonElement>) {
        if (gesture.current?.pointer === event.pointerId) clear();
      },
      onClick(event: MouseEvent<HTMLButtonElement>) {
        if (suppressClick.current && event.detail !== 0) {
          suppressClick.current = false;
          return;
        }
        choose(kind);
      },
    };
  }

  const placement = pending?.game === game ? pending : null;
  return {
    board,
    selected,
    axis,
    placement,
    previewWall: ghost?.wall ?? placement?.wall,
    preview: ghost
      ? ghost.preview
      : placement && selected
        ? previewSnap(game, placement.wall, selected).preview
        : null,
    ghost,
    returning,
    clear,
    rotate,
    tap,
    tray,
    refusal: refusal?.game === game ? refusal.reason : null,
    confirm: () => {
      if (placement && selected) commit(placement.wall, selected);
    },
  };
}
