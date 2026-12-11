/**
 * Server-side access to the portfolio's Supabase tables (REST, service role key).
 * Kept free of next/cache so proxy.ts can import it.
 */

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function supabaseConfig() {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? { url, key } : null;
}

export async function rest(path: string, init: RequestInit = {}) {
  const cfg = supabaseConfig();
  if (!cfg) throw new Error("Supabase is not configured (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY).");
  const res = await fetch(`${cfg.url}/rest/v1/${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${cfg.key}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Supabase ${res.status}: ${detail.slice(0, 300)}`);
  }
  return res;
}

/** Is this a published article's slug? Uncached: used by proxy.ts for slugs it doesn't know. */
export async function isPublishedSlug(slug: string): Promise<boolean> {
  if (!supabaseConfig() || !SLUG_PATTERN.test(slug)) return false;
  try {
    const res = await rest(`portfolio_articles?select=slug&published=eq.true&slug=eq.${slug}`);
    return ((await res.json()) as unknown[]).length > 0;
  } catch {
    return false;
  }
}
