"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { DbArticle } from "../../lib/articles-db";
import { removeArticle, saveArticle, type FormState } from "./actions";
import { field, primary, secondary } from "./styles";

function slugify(title: string) {
  return title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

/** Markdown shortcuts: wrap the selection, or insert a block on its own line. */
const TOOLS: { label: string; title: string; before: string; after?: string; block?: boolean; sample: string }[] = [
  { label: "Titre", title: "Intertitre", before: "## ", block: true, sample: "Intertitre" },
  { label: "Sous-titre", title: "Sous-intertitre", before: "### ", block: true, sample: "Sous-intertitre" },
  { label: "G", title: "Gras", before: "**", after: "**", sample: "texte en gras" },
  { label: "I", title: "Italique", before: "*", after: "*", sample: "texte en italique" },
  { label: "Lien", title: "Lien", before: "[", after: "](https://)", sample: "texte du lien" },
  { label: "Liste", title: "Liste à puces", before: "- ", block: true, sample: "Élément" },
  { label: "Citation", title: "Citation", before: "> ", block: true, sample: "Citation" },
  { label: "Image", title: "Image (adresse d'une image en ligne)", before: "![", after: "](https://)", block: true, sample: "Description de l'image" },
  { label: "Séparateur", title: "Ligne de séparation", before: "---", block: true, sample: "" },
];

function Counter({ value, max }: { value: string; max: number }) {
  return (
    <span className={`text-xs tabular-nums ${value.length > max ? "text-[#B3261E]" : "text-black/40"}`}>
      {value.length} / {max}
    </span>
  );
}

export function ArticleForm({ article, saved = false }: { article?: DbArticle; saved?: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveArticle, {});
  const [title, setTitle] = useState(article?.title ?? "");
  const [slug, setSlug] = useState(article?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(article));
  const [seoTitle, setSeoTitle] = useState(article?.seo_title ?? "");
  const [excerpt, setExcerpt] = useState(article?.excerpt ?? "");
  const [body, setBody] = useState(article?.body ?? "");
  const [dirty, setDirty] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Ctrl/Cmd + S saves.
  useEffect(() => {
    const save = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        formRef.current?.requestSubmit();
      }
    };
    window.addEventListener("keydown", save);
    return () => window.removeEventListener("keydown", save);
  }, []);

  function insert(tool: (typeof TOOLS)[number]) {
    const area = bodyRef.current;
    if (!area) return;
    const { selectionStart: start, selectionEnd: end } = area;
    const selected = body.slice(start, end) || tool.sample;
    let before = tool.before;
    if (tool.block) {
      const lineStart = body.lastIndexOf("\n", start - 1) + 1;
      if (start !== lineStart) before = `\n\n${before}`;
      else if (lineStart > 0 && body[lineStart - 2] !== "\n") before = `\n${before}`;
    }
    const text = `${before}${selected}${tool.after ?? ""}`;
    const next = body.slice(0, start) + text + body.slice(end);
    setBody(next);
    setDirty(true);
    requestAnimationFrame(() => {
      area.focus();
      const from = start + before.length;
      area.setSelectionRange(from, from + selected.length);
    });
  }

  const words = body.trim() ? body.trim().split(/\s+/).length : 0;

  return (
    <div className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin" className="text-sm text-black/55 transition-colors hover:text-[#7660D8]">
          ← Tous les articles
        </Link>
        {article ? (
          <div className="flex flex-wrap gap-3 text-sm">
            <Link href={`/admin/preview?slug=${article.slug}`} className="text-[#5B46B8] underline underline-offset-4">
              Aperçu
            </Link>
            {article.published ? (
              <a href={`/writing/${article.slug}`} target="_blank" rel="noreferrer" className="text-[#5B46B8] underline underline-offset-4">
                Voir sur le site ↗
              </a>
            ) : null}
          </div>
        ) : null}
      </div>

      <form
        ref={formRef}
        action={(data) => {
          setDirty(false);
          return action(data);
        }}
        onChange={() => setDirty(true)}
        className="mt-6 grid gap-8 lg:grid-cols-[1fr_20rem]"
      >
        <input type="hidden" name="original" value={article?.slug ?? ""} />

        <div className="grid content-start gap-5">
          <label className="grid gap-2">
            <span className="sr-only">Titre</span>
            <input
              name="title"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                if (!slugTouched) setSlug(slugify(event.target.value));
              }}
              placeholder="Titre de l'article"
              required
              maxLength={300}
              className="w-full border-0 border-b border-black/15 bg-transparent pb-3 text-[2rem] leading-tight font-medium tracking-[-0.04em] outline-none placeholder:text-black/25 focus:border-[#7660D8]"
            />
          </label>

          <label className="grid gap-2 text-sm text-black/70">
            <span className="flex justify-between">
              Résumé <span className="text-black/40">(sous le titre, sur /writing et sur Google)</span>
            </span>
            <textarea
              name="excerpt"
              value={excerpt}
              onChange={(event) => setExcerpt(event.target.value)}
              rows={3}
              className={field}
            />
            <Counter value={excerpt} max={600} />
          </label>

          <div className="grid gap-2">
            <span className="flex flex-wrap items-baseline justify-between gap-2 text-sm text-black/70">
              Texte <span className="text-xs text-black/40">Markdown · {words} mots</span>
            </span>
            <div className="flex flex-wrap gap-1.5" role="toolbar" aria-label="Mise en forme">
              {TOOLS.map((tool) => (
                <button
                  key={tool.label}
                  type="button"
                  title={tool.title}
                  aria-label={tool.title}
                  onClick={() => insert(tool)}
                  className={`h-8 rounded-lg border border-black/10 bg-white px-2.5 text-xs text-black/70 transition-colors hover:border-[#7660D8] hover:text-[#7660D8] ${
                    tool.label === "G" ? "font-bold" : tool.label === "I" ? "italic" : ""
                  }`}
                >
                  {tool.label}
                </button>
              ))}
            </div>
            <textarea
              ref={bodyRef}
              name="body"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              rows={26}
              spellCheck
              placeholder={"Écris ici.\n\n## Un intertitre\n\nUn paragraphe avec du **gras** et un [lien](https://…)."}
              className={`${field} min-h-[28rem] font-mono text-[15px] leading-7`}
            />
          </div>
        </div>

        <aside className="grid content-start gap-5 lg:sticky lg:top-6 lg:self-start">
          <div className="grid gap-4 rounded-[22px] border border-black/10 bg-white p-5">
            <label className="flex items-center justify-between gap-3 text-sm">
              <span>
                <span className="block font-medium">Publié</span>
                <span className="text-xs text-black/50">Décoché = brouillon, invisible sur le site</span>
              </span>
              <input
                type="checkbox"
                name="published"
                defaultChecked={article?.published ?? false}
                className="size-5 accent-[#7660D8]"
              />
            </label>
            <button type="submit" disabled={pending} className={primary}>
              {pending ? "Enregistrement…" : "Enregistrer"}
            </button>
            <p className="text-center text-xs text-black/40">Ctrl / ⌘ + S</p>
            {state.error ? (
              <p role="alert" className="rounded-xl bg-[#B3261E]/10 px-3 py-2 text-sm text-[#B3261E]">
                {state.error}
              </p>
            ) : saved && !dirty ? (
              <p role="status" className="rounded-xl bg-[#7660D8]/10 px-3 py-2 text-sm text-[#5B46B8]">
                Enregistré{article?.published ? " et en ligne." : " (brouillon)."}
              </p>
            ) : null}
          </div>

          <div className="grid gap-4 rounded-[22px] border border-black/10 bg-white p-5 text-sm text-black/70">
            <label className="grid gap-2">
              Date
              <input name="date" type="date" defaultValue={article?.date ?? today()} required className={field} />
            </label>
            <label className="grid gap-2">
              Adresse
              <span className="flex items-center rounded-xl border border-black/15 bg-white focus-within:border-[#7660D8]">
                <span className="pl-3 text-xs text-black/40">/writing/</span>
                <input
                  name="slug"
                  value={slug}
                  onChange={(event) => {
                    setSlugTouched(true);
                    setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
                  }}
                  required
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  title="Minuscules, chiffres et tirets"
                  className="w-full min-w-0 rounded-r-xl bg-transparent px-1 py-2.5 text-base outline-none"
                />
              </span>
              {article?.published && slug !== article.slug ? (
                <span className="text-xs text-[#B3261E]">L&apos;ancienne adresse ne marchera plus.</span>
              ) : null}
            </label>
            <label className="grid gap-2">
              <span>
                Titre SEO <span className="text-black/40">(optionnel, plus court)</span>
              </span>
              <input
                name="seo_title"
                value={seoTitle}
                onChange={(event) => setSeoTitle(event.target.value)}
                maxLength={120}
                className={field}
              />
              <Counter value={seoTitle} max={60} />
            </label>
          </div>
        </aside>
      </form>

      {article ? (
        <form
          action={removeArticle}
          onSubmit={(event) => {
            if (!window.confirm(`Supprimer « ${article.title} » ? C'est définitif.`)) event.preventDefault();
          }}
          className="mt-12 border-t border-black/10 pt-6"
        >
          <input type="hidden" name="slug" value={article.slug} />
          <button type="submit" className={`${secondary} hover:border-[#B3261E] hover:text-[#B3261E]`}>
            Supprimer l&apos;article
          </button>
        </form>
      ) : null}
    </div>
  );
}
