import { z } from 'zod';
import { fetchPublicRows } from '~/lib/publicData';

export const NOTICE_MAX_LENGTH = 200;

const noticesSchema = z.array(z.object({ message: z.string() }));

/** Returns the current site notice, or '' when there isn't one. */
export async function fetchNotice(signal?: AbortSignal): Promise<string> {
  const rows = await fetchPublicRows(
    'notices?select=message&order=id.desc&limit=1',
    signal,
  );
  const [latest] = noticesSchema.parse(rows);
  return latest?.message ?? '';
}
