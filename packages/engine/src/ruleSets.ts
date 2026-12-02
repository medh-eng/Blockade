import type { RuleSet } from "./types.ts";

/** The starting inventories for Classic and Arsenal duels. */
export const RULE_SETS: Readonly<Record<RuleSet["id"], RuleSet>> = {
  classic: { id: "classic", stock: { stone: 10, phantom: 0, gate: 0 } },
  arsenal: { id: "arsenal", stock: { stone: 8, phantom: 1, gate: 1 } },
};
