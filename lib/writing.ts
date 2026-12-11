import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { isWritingSlug, writing, type WritingPost, type WritingSlug } from "../app/_data/writing";
import { publishedArticle, publishedArticles, type DbArticle } from "./articles-db";

export type { WritingPost };

function readPost(slug: WritingSlug): WritingPost {
  const file = path.join(process.cwd(), "content", "blog", `${slug}.en.mdx`);
  const { data } = matter(fs.readFileSync(file, "utf8"));
  const title = data.title;
  const date = data.date;
  const excerpt = data.excerpt;
  if (typeof title !== "string" || typeof date !== "string" || typeof excerpt !== "string") {
    throw new Error(`Missing title, date or excerpt in content/blog/${slug}.en.mdx`);
  }
  // Optional shorter title for search results and share cards, when the title runs long.
  const seoTitle = typeof data.seoTitle === "string" ? data.seoTitle : undefined;
  return { slug, source: "file", title, date, excerpt, seoTitle };
}

function fromDb(article: DbArticle): WritingPost {
  return {
    slug: article.slug,
    source: "db",
    title: article.title,
    date: article.date,
    excerpt: article.excerpt,
    seoTitle: article.seo_title ?? undefined,
  };
}

export function getFilePosts(): WritingPost[] {
  return writing.map(readPost);
}

/** Every essay, newest first: the files and the articles published from /admin. */
export async function getWritingPosts(): Promise<WritingPost[]> {
  const files = getFilePosts();
  const db = (await publishedArticles()).filter((article) => !isWritingSlug(article.slug)).map(fromDb);
  if (db.length === 0) return files;
  // Stable sort: same-day essays keep their curated order, admin articles first.
  return [...db, ...files].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export async function getWritingPost(slug: string): Promise<WritingPost | undefined> {
  if (isWritingSlug(slug)) return readPost(slug);
  const article = await publishedArticle(slug);
  return article ? fromDb(article) : undefined;
}

/** Markdown body of an article written in /admin. */
export async function getDbBody(slug: string): Promise<string | undefined> {
  return (await publishedArticle(slug))?.body;
}
