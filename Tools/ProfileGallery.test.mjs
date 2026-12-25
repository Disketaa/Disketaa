import assert from 'node:assert/strict';
import test from 'node:test';
import { ProfileGalleryLayout } from '../Source/Components/ProfileGalleryLayout.ts';
import { ProfileServices } from '../Source/Content/Portfolio.ts';

test('gallery periods pack every cell and separate repeated service IDs on every adjacent row including the seam', () => {
  const { cards, rowCount, columns } = ProfileGalleryLayout;
  assert.equal(rowCount % 2, 0);
  const rows = Array.from({ length: rowCount }, (_, row) =>
    cards.filter((card) => card.row === row),
  );
  const unique = new Set();
  const artwork = new Set();
  for (const [index, row] of rows.entries()) {
    let nextColumn = 0;
    const ids = new Set();
    const previousIds = new Set(
      rows[(index + rowCount - 1) % rowCount].flatMap(({ tile }) =>
        tile.kind === 'service' ? [tile.service.id] : [],
      ),
    );
    for (const { tile, column } of row) {
      assert.equal(column, nextColumn);
      nextColumn += tile.kind === 'art' ? 2 : 1;
      if (tile.kind === 'art') artwork.add(tile.atlas + ':' + tile.position);
      else {
        assert.ok(!ids.has(tile.service.id));
        assert.ok(!previousIds.has(tile.service.id));
        ids.add(tile.service.id);
        unique.add(tile.service.id);
      }
    }
    assert.equal(nextColumn, columns);
  }
  assert.deepEqual(
    [...unique].sort((a, b) => a - b),
    ProfileServices.map(({ id }) => id),
  );
  assert.equal(artwork.size, 8);
  assert.equal(cards.filter(({ tile }) => tile.kind === 'art').length, 8);
  assert.equal(new Set(ProfileServices.map(({ icon }) => icon)).size, 20);
});
