import { useEffect, useRef, useState } from "react";
import type { RuleSet } from "@obelisk/engine";
import { RULE_NAMES } from "./LocalMatch";
import { timeControls } from "./clock";
import type { TimeControl } from "./clock";

export type SetupOptions = { ruleSet: RuleSet["id"]; timeControl: TimeControl; flipBoard: boolean };

export function MatchSetup({
  options,
  onStart,
  onClose,
}: {
  options: SetupOptions;
  onStart: (options: SetupOptions) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [setup, setSetup] = useState(options);
  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      className="duel-sheet"
      ref={ref}
      aria-labelledby="setup-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <h2 id="setup-title">Pass &amp; Play setup</h2>
      <div className="setup-options" role="group" aria-label="Duel rules">
        {(["classic", "arsenal"] as const).map((ruleSet) => (
          <button
            key={ruleSet}
            type="button"
            className="shell-button"
            aria-pressed={setup.ruleSet === ruleSet}
            onClick={() => setSetup({ ...setup, ruleSet })}
          >
            {RULE_NAMES[ruleSet]}
          </button>
        ))}
      </div>
      <div className="setup-options" role="group" aria-label="Time control">
        {(Object.keys(timeControls) as TimeControl[]).map((timeControl) => (
          <button
            key={timeControl}
            type="button"
            className="shell-button"
            aria-pressed={setup.timeControl === timeControl}
            onClick={() => setSetup({ ...setup, timeControl })}
          >
            {timeControls[timeControl].label}
          </button>
        ))}
      </div>
      <label className="shell-button placement-setting">
        <input
          type="checkbox"
          checked={setup.flipBoard}
          onChange={(event) => setSetup({ ...setup, flipBoard: event.target.checked })}
        />
        Flip the board each turn
      </label>
      <button type="button" className="shell-button shell-primary" onClick={() => onStart(setup)}>
        Play duel
      </button>
      <button type="button" className="shell-button" onClick={onClose}>
        Cancel
      </button>
    </dialog>
  );
}
