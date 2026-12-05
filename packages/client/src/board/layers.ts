import { Container } from "pixi.js";

export function createLayers() {
  const terrain = new Container({ label: "terrain" });
  const slab = new Container({ label: "slab" });
  const cells = new Container({ label: "cells" });
  const goalTint = new Container({ label: "goalTint" });
  terrain.addChild(slab, cells, goalTint);

  const coordinates = new Container({ label: "coordinates" });
  const grooveHighlights = new Container({ label: "grooveHighlights" });
  const paths = new Container({ label: "paths" });
  const walls = new Container({ label: "walls" });
  const moveDots = new Container({ label: "moveDots" });
  const pawns = new Container({ label: "pawns" });
  const fx = new Container({ label: "fx" });
  const dragGhost = new Container({ label: "dragGhost" });
  const root = new Container({ eventMode: "none" });
  root.addChild(terrain, coordinates, grooveHighlights, paths, walls, moveDots, pawns, fx, dragGhost);
  return {
    root,
    terrain,
    slab,
    cells,
    goalTint,
    coordinates,
    grooveHighlights,
    paths,
    walls,
    moveDots,
    pawns,
    fx,
    dragGhost,
  };
}
