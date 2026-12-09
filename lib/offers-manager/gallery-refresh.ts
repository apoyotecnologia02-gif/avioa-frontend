import type { GalleryPage } from './gallery-types';

export type GalleryResult = { key: string; queryKey: string; data: GalleryPage };
export type GalleryFailure = { key: string; message: string };

/** Retain results only for the same filters/page while a newer request is pending. */
export function galleryLoadView(
  queryKey: string,
  requestKey: string,
  result: GalleryResult | null,
  failure: GalleryFailure | null,
) {
  const data = result?.queryKey === queryKey ? result.data : null;
  const error = failure?.key === requestKey ? failure.message : '';
  const pending = result?.key !== requestKey && !error;
  return { data, error, pending, busy: pending && !data, refreshing: pending && !!data };
}

/** Focus can revalidate a visible, idle catalogue at most once every 30 seconds. */
export function shouldRefreshGallery(visible: boolean, pending: boolean, requestedAt: number, now: number) {
  return visible && !pending && now - requestedAt >= 30_000;
}
