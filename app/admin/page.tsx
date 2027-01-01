import { Suspense } from "react";
import Link from "next/link";
import { allArticles } from "../../lib/articles-db";
import { formatWritingDate } from "../_data/writing";
import { logout } from "./actions";
import { AdminGate, Loading } from "./gate";
import { primary, secondary } from "./styles";

async function ArticleList({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const { deleted } = await searchParams;
  let articles;
  try {
    articles = await allArticles();
  } catch (error) {
    console.error("[admin] list failed:", error);
    return (
      <p role="alert" className="mt-10 rounded-2xl border border-[#B3261E]/30 bg-white p-5 text-sm text-[#B3261E]">
        Impossible de lire les articles. La table <code>portfolio_articles</code> existe-t-elle dans Supabase ?
        (fichier <code>supabase/migrations/20261211120000_portfolio_articles.sql</code>)
      </p>
    );
  }

  return (
    <>
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-medium tracking-[-0.04em]">Articles</h1>
          <p className="mt-1 text-sm text-black/55">
            Publiés ici, ils apparaissent sur /writing en quelques secondes, sans déploiement.
          </p>
        </div>
        <div className="flex gap-3">
          <form action={logout}>
            <button type="submit" className={secondary}>
              Se déconnecter
            </button>
          </form>
          <Link href="/admin/new" className={primary}>
            + Nouvel article
          </Link>
        </div>
      </div>
      {deleted ? (
        <p role="status" className="mt-6 text-sm text-black/60">
          Article supprimé.
        </p>
      ) : null}
      {articles.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-dashed border-black/20 p-8 text-center text-sm text-black/55">
          Aucun article pour l&apos;instant. Les essais déjà en ligne (fichiers) restent sur /writing.
        </p>
      ) : (
        <ul className="mt-8 divide-y divide-black/10 border-y border-black/10">
          {articles.map((article) => (
            <li key={article.slug}>
              <Link
                href={`/admin/edit?slug=${article.slug}`}
                className="group grid gap-1 py-5 sm:grid-cols-[8rem_1fr_auto] sm:items-baseline sm:gap-6"
              >
                <span className="text-xs tabular-nums text-black/50">{formatWritingDate(article.date)}</span>
                <span className="text-lg tracking-[-0.02em] group-hover:text-[#7660D8]">{article.title}</span>
                <span
                  className={`w-fit rounded-full px-2.5 py-1 text-xs ${
                    article.published ? "bg-[#7660D8]/10 text-[#5B46B8]" : "bg-black/5 text-black/55"
                  }`}
                >
                  {article.published ? "Publié" : "Brouillon"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function AdminPage(props: PageProps<"/admin">) {
  return (
    <Suspense fallback={<Loading />}>
      <AdminGate>
        <ArticleList searchParams={props.searchParams} />
      </AdminGate>
    </Suspense>
  );
}
