import { cn } from "../../lib/cn";
import { ImageSlot } from "../content/Cards";

/*
  Portfolio Grid (225:1270) | the right side of Welcome
  3 columns of tiles, 8px gaps. Each grid is 3 rows tall (one screen), and a second copy sits under it so the
  track can scroll up forever: 24s, linear, one grid plus its gap per loop (Figma Scroll Track 225:641)
  Tiles (225:643): grey-975 fill, same as the side panel | Grey/300 stroke, 0.2px, dash 6 6, centred on the edge, radius 10
  CSS dashed borders can't set dash length, so the stroke is an SVG rect | 0.2px can't render, so it's 1px at 20% (same ink)
  Portfolio example tiles hold an image, empty for now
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
        <div key={i} className="relative rounded-field bg-grey-975" style={{ height: TILE_H }}>
          {t.image && t.src && <ImageSlot src={t.src} alt={t.alt} className="size-full rounded-field bg-grey-975" />}
          <svg className="pointer-events-none absolute inset-0 size-full overflow-visible text-grey-300" aria-hidden>
            <rect width="100%" height="100%" rx="10" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1" strokeDasharray="6 6" />
          </svg>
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
