"use server";

import { cookies } from "next/headers";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { isWritingSlug } from "../_data/writing";
import {
  ARTICLES_TAG,
  SLUG_PATTERN,
  createArticle,
  deleteArticle,
  getArticle,
  updateArticle,
  type ArticleInput,
} from "../../lib/articles-db";
import { SESSION_COOKIE, checkPassword, isAdmin, newSessionValue } from "../../lib/admin-auth";

export type FormState = { error?: string };

// A few wrong passwords in a row slow the next tries down (per server instance).
let failures = 0;
let lastFailure = 0;

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const jar = await cookies();
  if (Date.now() - lastFailure > 15 * 60 * 1000) failures = 0;
  if (failures >= 5) await new Promise((resolve) => setTimeout(resolve, Math.min(failures, 20) * 500));
  const attempt = String(formData.get("password") ?? "");
  if (!checkPassword(attempt)) {
    failures += 1;
    lastFailure = Date.now();
    await new Promise((resolve) => setTimeout(resolve, 600));
    return { error: "Mot de passe incorrect." };
  }
  failures = 0;
  const session = newSessionValue();
  jar.set(SESSION_COOKIE, session.value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: session.maxAge,
  });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete({ name: SESSION_COOKIE, path: "/admin" });
  redirect("/admin");
}

function text(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").replace(/\r\n/g, "\n").trim();
}

export async function saveArticle(_: FormState, formData: FormData): Promise<FormState> {
  if (!(await isAdmin())) return { error: "Session expirée : reconnecte-toi dans un autre onglet, puis réessaie." };

  const original = text(formData, "original");
  const input: ArticleInput = {
    slug: text(formData, "slug").toLowerCase(),
    title: text(formData, "title"),
    seo_title: text(formData, "seo_title") || null,
    date: text(formData, "date"),
    excerpt: text(formData, "excerpt"),
    body: text(formData, "body"),
    published: formData.get("published") === "on",
  };

  if (!input.title) return { error: "Il manque le titre." };
  if (input.title.length > 300) return { error: "Le titre fait plus de 300 caractères." };
  if (!SLUG_PATTERN.test(input.slug) || input.slug.length > 120) {
    return { error: "L'adresse ne peut contenir que des minuscules, des chiffres et des tirets (ex. mon-article)." };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) return { error: "La date n'est pas valide." };
  if (input.seo_title && input.seo_title.length > 120) return { error: "Le titre SEO fait plus de 120 caractères." };
  if (input.excerpt.length > 600) return { error: "Le résumé fait plus de 600 caractères." };
  if (input.published && !input.excerpt) return { error: "Ajoute un résumé avant de publier (il sert sur /writing et sur Google)." };
  if (input.published && !input.body) return { error: "L'article est vide." };
  if (isWritingSlug(input.slug)) return { error: "Cette adresse est déjà prise par un essai existant." };

  try {
    if (input.slug !== original && (await getArticle(input.slug))) {
      return { error: "Un autre article utilise déjà cette adresse." };
    }
    if (original) await updateArticle(original, input);
    else await createArticle(input);
  } catch (error) {
    console.error("[admin] save failed:", error);
    return { error: "L'enregistrement a échoué (base injoignable ?). Ton texte est toujours là : réessaie." };
  }

  updateTag(ARTICLES_TAG);
  redirect(`/admin/edit?slug=${input.slug}&saved=1`);
}

export async function removeArticle(formData: FormData) {
  if (!(await isAdmin())) redirect("/admin");
  const slug = text(formData, "slug");
  if (SLUG_PATTERN.test(slug)) {
    await deleteArticle(slug);
    updateTag(ARTICLES_TAG);
  }
  redirect("/admin?deleted=1");
}
