import { z } from 'zod';
import { fetchPublicRows } from '~/lib/publicData';

export const NAV_LABEL_MAX_LENGTH = 30;

const navLinksSchema = z.array(
  z.object({
    id: z.number(),
    label: z.string(),
    url: z.string().startsWith('https://'),
  }),
);

export type NavLink = z.infer<typeof navLinksSchema>[number];

/** Returns the links admins have added to the sidebar, oldest first. */
export async function fetchNavLinks(signal?: AbortSignal): Promise<NavLink[]> {
  const rows = await fetchPublicRows(
    'nav_links?select=id,label,url&order=id',
    signal,
  );
  return navLinksSchema.parse(rows);
}

/** Cleans up a typed address, or returns null if it isn't a valid link. */
export function normalizeUrl(input: string): string | null {
  const trimmed = input.trim().replace(/^http:\/\//i, 'https://');
  const withScheme = /^https:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const url = new URL(withScheme);
    // A bare word like "exams" parses, but isn't a real site
    return url.hostname.includes('.') ? url.href : null;
  } catch {
    return null;
  }
}
