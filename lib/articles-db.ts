import { cacheLife, cacheTag } from "next/cache";
import { SLUG_PATTERN, isPublishedSlug, rest, supabaseConfig as config } from "./supabase-rest";

/**
 * Articles written in the admin panel, stored in Supabase (table portfolio_articles).
 * Only the server talks to Supabase, with the service role key; nothing here reaches the browser.
 * Without SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, the site shows the file essays only.
 */

export const ARTICLES_TAG = "articles";

export type DbArticle = {
  slug: string;
  title: string;
  seo_title: string | null;
  date: string;
  excerpt: string;
  body: string;
  published: boolean;
  updated_at: string;
};

export type ArticleInput = Omit<DbArticle, "updated_at">;

export { SLUG_PATTERN, isPublishedSlug };
export const articlesConfigured = () => config() !== null;

const COLUMNS = "slug,title,seo_title,date,excerpt,body,published,updated_at";

/** Published articles, newest first. Cached; the admin's saves expire the cache at once. */
export async function publishedArticles(): Promise<DbArticle[]> {
  "use cache";
  cacheTag(ARTICLES_TAG);
  if (!config()) return [];
  try {
    const res = await rest(`portfolio_articles?select=${COLUMNS}&published=eq.true&order=date.desc`);
    cacheLife("hours");
    return (await res.json()) as DbArticle[];
  } catch (error) {
    // Supabase unreachable or the table not created yet: show the file essays, retry soon.
    console.error("[articles] could not read published articles:", error);
    cacheLife("minutes");
    return [];
  }
}

/** One published article, read on its own so a new slug is never hidden behind the cached list. */
export async function publishedArticle(slug: string): Promise<DbArticle | undefined> {
  "use cache";
  cacheTag(ARTICLES_TAG);
  if (!config() || !SLUG_PATTERN.test(slug)) return undefined;
  try {
    const res = await rest(`portfolio_articles?select=${COLUMNS}&published=eq.true&slug=eq.${slug}`);
    cacheLife("hours");
    return ((await res.json()) as DbArticle[])[0];
  } catch (error) {
    console.error("[articles] could not read an article:", error);
    cacheLife("minutes");
    return undefined;
  }
}

// Admin only below: never cached, drafts included.

export async function allArticles(): Promise<DbArticle[]> {
  const res = await rest(`portfolio_articles?select=${COLUMNS}&order=date.desc,updated_at.desc`);
  return (await res.json()) as DbArticle[];
}

export async function getArticle(slug: string): Promise<DbArticle | undefined> {
  if (!SLUG_PATTERN.test(slug)) return undefined;
  const res = await rest(`portfolio_articles?select=${COLUMNS}&slug=eq.${slug}`);
  return ((await res.json()) as DbArticle[])[0];
}

export async function createArticle(input: ArticleInput) {
  await rest("portfolio_articles", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify(input),
  });
}

export async function updateArticle(originalSlug: string, input: ArticleInput) {
  await rest(`portfolio_articles?slug=eq.${originalSlug}`, {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ ...input, updated_at: new Date().toISOString() }),
  });
}

export async function deleteArticle(slug: string) {
  await rest(`portfolio_articles?slug=eq.${slug}`, { method: "DELETE" });
}
