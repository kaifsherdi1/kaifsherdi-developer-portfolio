/**
 * Room in the page for one of the hall's banners. On phones and tablets, with the 3D world
 * on, the camera stops square in front of that banner while this block is in the middle of
 * the screen (see `world/keys.ts`). Hidden on wide screens and without the world.
 */
export function ExhibitWindow({ id }: { id: string }) {
  return <div className="exhibit-window" data-window={id} aria-hidden="true" />
}
