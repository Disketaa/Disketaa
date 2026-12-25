import { ProfileServices } from '../Content/Portfolio.ts';

type Service = (typeof ProfileServices)[number];
type ArtTile = { kind: 'art'; atlas: 'wave' | 'vase'; position: string };
type Tile = { kind: 'service'; service: Service } | ArtTile;
type Slot = { kind: 'service' } | ArtTile;
const columns = 8;
const artwork: readonly ArtTile[] = [
  { kind: 'art', atlas: 'wave', position: '0px 0px' },
  { kind: 'art', atlas: 'vase', position: '0px 0px' },
  { kind: 'art', atlas: 'wave', position: '-752px 0px' },
  { kind: 'art', atlas: 'vase', position: '0px -304px' },
  { kind: 'art', atlas: 'wave', position: '0px -304px' },
  { kind: 'art', atlas: 'vase', position: '0px -608px' },
  { kind: 'art', atlas: 'wave', position: '-752px -304px' },
  { kind: 'art', atlas: 'vase', position: '0px -912px' },
];

// Artwork is rare and spans two columns; pack the gaps without repeating adjacent labels.
const serviceSlot = { kind: 'service' } as const;
const slots: Slot[] = artwork.flatMap((art) => [
  ...Array.from({ length: 5 }, () => serviceSlot),
  art,
]);
function packCards() {
  const cards: { tile: Tile; row: number; column: number }[] = [];
  const pools = [
    ProfileServices.filter((_, index) => index % 2 === 0),
    ProfileServices.filter((_, index) => index % 2 === 1),
  ] as const;
  const cursors = [0, 0];
  let occupied = 0;
  function place(slot: Slot) {
    const row = Math.floor(occupied / columns);
    const column = occupied % columns;
    const parity = row % 2 === 0 ? 0 : 1;
    const pool = pools[parity];
    let tile: Tile;
    if (slot.kind === 'art') tile = slot;
    else {
      const service = pool[(cursors[parity] ?? 0) % pool.length];
      if (!service) throw new Error('Empty gallery service pool');
      tile = { kind: 'service', service };
      cursors[parity] = (cursors[parity] ?? 0) + 1;
    }
    cards.push({ tile, row, column });
    occupied += tile.kind === 'art' ? 2 : 1;
  }
  for (const slot of slots) {
    if (slot.kind === 'art' && occupied % columns === columns - 1) place(serviceSlot);
    place(slot);
  }
  while (occupied % columns) place(serviceSlot);
  // The repeated period must have even rows: color and neighboring ID pools align at the seam.
  if ((occupied / columns) % 2) {
    for (let column = 0; column < columns; column++) place(serviceSlot);
  }
  return { cards, rowCount: occupied / columns, columns };
}
export const ProfileGalleryLayout = packCards();
