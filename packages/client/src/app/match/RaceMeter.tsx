import type { CSSProperties } from "react";
import type { Side } from "@obelisk/engine";
import { routeSteps } from "../../board/pathSight";
import type { RacePaths } from "../../board/pathSight";
import { SIDE_NAMES } from "./LocalMatch";

export function RaceMeter({ paths, turn }: { paths: RacePaths; turn: Side }) {
  const rival = turn === 0 ? 1 : 0;
  const ownSteps = routeSteps(paths[turn]);
  const rivalSteps = routeSteps(paths[rival]);
  const share = (100 * (rivalSteps + 1)) / (ownSteps + rivalSteps + 2);
  return (
    <div
      className="race-meter"
      aria-label={`Race to the goal. ${SIDE_NAMES[turn]} ${ownSteps} steps, ${SIDE_NAMES[rival]} ${rivalSteps} steps.`}
      role="group"
    >
      <span>
        You <strong className={`side-${turn}`}>{ownSteps}</strong>
      </span>
      <div className={`race-track side-${rival}`} aria-hidden="true">
        <i className={`side-${turn}`} style={{ "--race-share": `${share}%` } as CSSProperties} />
      </div>
      <span>
        <strong className={`side-${rival}`}>{rivalSteps}</strong> Rival
      </span>
    </div>
  );
}
