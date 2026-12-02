import { ANCHORS, CELLS } from "./fastGeometry.ts";

function tables(seed: number) {
  const next = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return seed >>> 0;
  };
  return {
    modes: Uint32Array.from({ length: 2 }, next),
    turn: Uint32Array.from({ length: 2 }, next),
    pawns: Uint32Array.from({ length: CELLS * 2 }, next),
    stock: Uint32Array.from({ length: 6 * 11 }, next),
    walls: Uint32Array.from({ length: ANCHORS.length * 24 }, next),
  };
}

export const ZOBRIST = /* @__PURE__ */ tables(0x58f1a9d3);
