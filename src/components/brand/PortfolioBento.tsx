import { cn } from "../../lib/cn";
import { ImageSlot } from "../content/Cards";

/*
  Portfolio Grid (225:1270) | the right side of Welcome
  3 columns of tiles, 8px gaps. Each grid is 3 rows tall (one screen), and a second copy sits under it so the
  track can scroll up forever: 24s, linear, one grid plus its gap per loop (Figma Scroll Track 225:641)
  Tiles: grey-975 with a faint dashed border | portfolio example tiles hold an image, empty for now
  (Guidelines 4: images in the frames are context only) | the track stays still with reduced motion
  To show real examples, pass src for the image tiles in EXAMPLES
*/

type Tile = { image: boolean; src?: string; alt?: string };

/* which tiles hold a portfolio example, in the order of the two Figma grids (225:642, 225:661) */
const EXAMPLES: Tile[][] = [
  [false, true, false, true, false, true, false, true, false].map((image) => ({ image })),
  [true, false, true, false, true, false, false, true, false].map((image) => ({ image })),
];

/* three rows fill the window: 100vh minus the 4px frame padding top and bottom and the two 8px row gaps */
const TILE_H = "calc((100vh - 8px - 16px) / 3)";

function Grid({ tiles }: { tiles: Tile[] }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {tiles.map((t, i) => (
        <div key={i} className="overflow-hidden rounded-field border border-dashed border-grey-300/20 bg-grey-975" style={{ height: TILE_H }}>
          {t.image && <ImageSlot src={t.src} alt={t.alt} className="size-full" />}
        </div>
      ))}
    </div>
  );
}

export function PortfolioBento({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("h-full overflow-hidden rounded-field", className)}>
      <div className="flex flex-col gap-2 animate-bento-scroll motion-reduce:animate-none">
        {EXAMPLES.map((tiles, i) => (
          <Grid key={i} tiles={tiles} />
        ))}
      </div>
    </div>
  );
}
