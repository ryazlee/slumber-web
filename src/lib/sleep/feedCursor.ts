/** Keyset cursor for lists ordered by sleep_date, created_at, id (all descending). */

export type FeedKeyset = {
  sleepDate: string;
  createdAt: string;
  id: string;
};

export function encodeFeedCursor(post: FeedKeyset): string {
  return `${post.sleepDate}|${post.createdAt}|${post.id}`;
}

export function parseFeedCursor(cursor?: string | null): FeedKeyset | null {
  if (!cursor) return null;
  const parts = cursor.split('|');
  if (parts.length < 3) return null;
  const sleepDate = parts[0];
  const id = parts[parts.length - 1];
  const createdAt = parts.slice(1, -1).join('|');
  if (!sleepDate || !createdAt || !id) return null;
  return { sleepDate, createdAt, id };
}
