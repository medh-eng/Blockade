import type { Game, PositionSnapshot, Wall } from "./types.ts";

function wallCode(wall: Wall): string {
  const effect =
    wall.kind === "phantom" ? wall.enemyTurnsLeft : wall.kind === "gate" ? Number(wall.locked) : 0;
  return [wall.row, wall.col, wall.axis, wall.owner, wall.kind, effect].join(",");
}

/** Encodes the complete rules position, independent of the order walls were placed. */
export function positionSnapshot(game: Game): PositionSnapshot {
  const pawns = game.players.map(({ at, stock }) => [at.row, at.col, stock.stone, stock.phantom, stock.gate]);
  const key = JSON.stringify([game.ruleSet, game.turn, pawns, game.walls.map(wallCode).sort()]);
  let hash = 0x811c9dc5;
  for (let index = 0; index < key.length; index++) {
    hash = Math.imul(hash ^ key.charCodeAt(index), 0x01000193);
  }
  return { hash: hash >>> 0, key };
}
