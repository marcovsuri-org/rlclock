/**
 * Reads publicly visible rows straight from the database. Skips the Supabase
 * client so that public pages don't have to download it.
 */
export async function fetchPublicRows(
  query: string,
  signal?: AbortSignal,
): Promise<unknown> {
  const response = await fetch(
    `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/${query}`,
    {
      headers: { apikey: import.meta.env.VITE_SUPABASE_ANON_KEY },
      signal,
    },
  );
  if (!response.ok) throw new Error(`HTTP Error ${response.status}`);
  return response.json();
}
