# OBELISK — Rules specification (source of truth for the engine)

This file is normative. `packages/engine` must implement exactly this, and every rule below has (or must get) a unit test. If you change a rule, change this file, the tests, and `RULES_VERSION` in the same PR.

Current rules version: **1**, implemented by the reference engine.

---

## 1. Board and coordinates

- The board is 9×9 cells. Internally a cell is `{ row, col }` with `row 0` at the **top** (north) and `col 0` on the **left**.
- Human names: column letters `a`–`i` (left→right), rank numbers `1`–`9` (bottom→top). `name(row, col) = letter(col) + (9 - row)`. The engine's `cellName()` currently prints uppercase (`E1`). Notation (§6) uses lowercase.
- **Sides:** `0 = Ember` starts at `e1` (row 8, col 4) and wins on reaching row 0 (rank 9). `1 = Tide` starts at `e9` (row 0, col 4) and wins on reaching row 8 (rank 1).
- **Grooves and walls.** A wall is 2 cells long and sits in the groove between cells. It is identified by an **anchor** `{ row, col, axis }` with `0 ≤ row ≤ 7` and `0 ≤ col ≤ 7`. The anchor is the top-left cell of the 2×2 block whose centre point is the wall's midpoint.
  - `horizontal`: blocks movement between `(row, col)↔(row+1, col)` and `(row, col+1)↔(row+1, col+1)`.
  - `vertical`: blocks movement between `(row, col)↔(row, col+1)` and `(row+1, col)↔(row+1, col+1)`.

## 2. Turn structure

- Players alternate turns. Who goes first is a match setting (rematches alternate). On your turn you do exactly one of:
  1. **Move** your pawn (§3), or
  2. **Place** one wall from your stock (§4).
- Passing is not allowed, with one safety exception (§4.3).

## 3. Pawn movement

- **Step:** move one cell orthogonally if no wall blocks that edge and the target is empty.
- **Straight jump:** if the orthogonally adjacent cell holds the rival and nothing blocks you from it, you may jump to the cell directly behind the rival, as long as no wall or board edge is in the way.
- **Diagonal side-step:** only when that straight jump is blocked by a wall or the board edge, you may instead move to either cell diagonally adjacent to you that is beside the rival, if no wall blocks the edge between the rival's cell and that cell.
- A wall between you and the adjacent rival blocks both the jump and the side-steps.
- **Arsenal crossing rules** (§5) change which edges count as blocked for the moving player.
- **Pocket rule (Arsenal):** a move is illegal if, with every wall treated as solid, the destination has no route to the mover's goal. In practice this only matters when a Phase Gate would let a pawn into a sealed pocket.

## 4. Walls

### 4.1 Stock

| Rule set  | Stone | Phantom | Phase Gate | Total |
| --------- | ----- | ------- | ---------- | ----- |
| `classic` | 10    | 0       | 0          | 10    |
| `arsenal` | 8     | 1       | 1          | 10    |

Classic is the default for a new duel. Each match keeps its chosen rule set through every turn. Stock never refills. A Phantom that expires does not come back to its owner.

### 4.2 Placement legality (checked in this order; the first failure is the refusal reason)

1. `finished`: the game is over.
2. `bounds`: the anchor is outside `0..7` or the axis is invalid.
3. `stock`: the player has none of that wall type left.
4. `collision`: either blocked edge is already blocked by any wall, or a wall of the other axis has the same anchor (a cross).
5. `route`: after placing, with **all walls treated as solid** (Phantoms and unspent Gates included), at least one player has no path to their goal row. Pawns never block routes.

### 4.3 Having no legal action (safety rule)

Rule 4.2(5) keeps a path open for both players with every wall solid, so in almost every position the next cell on that path can be reached by a step, a jump or a side-step. A pathological position is still possible: the rival stands on the last cell of your path, in a walled corner of your goal row. For that case:

- If the side to move has no legal pawn move, they must place a wall if they have a legal one.
- If they have no legal move **and** no legal wall, their turn is passed automatically. The engine records this as the action `--`.

The engine must expose `hasLegalAction(game)`, and a constructed test must cover the forced pass.

## 5. Arsenal walls

- **Stone:** permanent and solid for both players.
- **Phantom:**
  - Solid for the rival and **passable for its owner**.
  - It has a counter `enemyTurnsLeft = 2` when placed. After each **accepted** turn by the rival, the counter goes down by 1. When a rival turn completes with the counter at 1, the Phantom is removed at the end of that turn.
  - Net effect: it blocks the rival during exactly their next two turns. The owner's turns and refused actions do not change the counter.
- **Phase Gate:**
  - Solid for the rival.
  - Its owner may cross it **once**, including as one leg of a jump or side-step. At the end of the move that crossed it, the Gate becomes **locked** and is then solid for both players, permanently.
- **Route checks** always treat Phantoms and unspent Gates as solid (§4.2 rule 5 and the pocket rule). This keeps "is there a path?" independent of timing and charges.

## 6. Notation

Notation is used in replays, the network protocol, puzzles and logs. It is lowercase and has no spaces.

| Action                              | Format                                    | Example      |
| ----------------------------------- | ----------------------------------------- | ------------ |
| Move                                | destination cell                          | `e2`         |
| Stone wall                          | the cell SW of the wall's midpoint + axis | `d1h`, `e3v` |
| Phantom                             | `p` prefix                                | `pd1h`       |
| Phase Gate                          | `g` prefix                                | `ge3v`       |
| Forced pass (§4.3)                  | `--`                                      | `--`         |
| Resign (meta, not an engine action) | `#resign`                                 |              |

**Wall name mapping:** the wall's midpoint is the shared corner of anchor cells `(row,col)`, `(row,col+1)`, `(row+1,col)`, `(row+1,col+1)`. Its name is the cell `(row+1, col)`, the south-west one, so wall names range over `a1`–`h8`. Example: anchor `{row 7, col 3, horizontal}` → cell `(8,3)` = `d1` → `d1h`.

A **match record** is `{ rulesVersion, ruleSet, first, timeControl?, actions: string[], result? }`. Replaying the accepted actions, including every automatic `--`, must reproduce the final state exactly. Timeout and resignation are recorded as match-layer results.

## 7. End of game

- **Win:** a pawn reaching its goal row wins immediately. No further actions are accepted.
- **Timeout:** in timed games, a player whose clock reaches 0 loses. (In ranked games the server's clock is the one that counts.)
- **Resign:** you lose.
- **Draw by repetition (rules v1):** if the same position (pawns, walls including Phantom counters and Gate states, stocks, side to move) appears for the **third** time, the game is a draw. The engine tracks position hashes.
- **Abort (online only, not an engine rule):** if a player makes no action within their first 30 seconds of the match, the match is aborted with no rating change.

## 8. Time controls

Written as `minutes|increment-seconds`. At launch:

| Name      | Control    | Use                                        |
| --------- | ---------- | ------------------------------------------ |
| Sprint    | `1\|2`     | casual, Pass & Play                        |
| **Blitz** | **`3\|2`** | single ranked queue at launch, Pass & Play |
| Classic   | `5\|3`     | casual, friends, Pass & Play               |
| Untimed   | —          | bots, Pass & Play, puzzles                 |

In Pass & Play, the active clock runs while the duel is visible. An accepted action earns the increment before the next player’s clock starts. A forced pass takes no time and earns no increment. Leaving the duel or backgrounding the app pauses the clock. It resumes when the duel is visible again.

## 9. Variants planned for later (not in rules v1)

- **Bullseye 4P:** four pawns race to a central goal cell, with 1st, 2nd and 3rd places scored.
- **Collapse:** the outer ring of cells drops away every N turns.

Each gets its own section here before any engine work starts.
