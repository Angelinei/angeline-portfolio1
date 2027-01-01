import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getArticle } from "../../../lib/articles-db";
import { formatWritingDate } from "../../_data/writing";
import { MarkdownBody } from "../../_components/writing-body";
import { AdminGate, Loading } from "../gate";

/** The article as it will read on /writing, drafts included. Admin only. */
async function Preview({ searchParams }: Pick<PageProps<"/admin/preview">, "searchParams">) {
  const { slug } = await searchParams;
  const article = typeof slug === "string" ? await getArticle(slug) : undefined;
  if (!article) notFound();
  return (
    <>
      <p className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#7660D8]/10 px-4 py-3 text-sm text-[#5B46B8]">
        <span>Aperçu {article.published ? "(publié)" : "(brouillon, invisible sur le site)"}</span>
        <Link href={`/admin/edit?slug=${article.slug}`} className="underline underline-offset-4">
          ← Retour à l&apos;éditeur
        </Link>
      </p>
      <article lang="en" className="mx-auto mt-12 max-w-[680px]">
        <p className="text-xs tabular-nums text-black/50">{formatWritingDate(article.date)}</p>
        <h1 className="mt-3 text-[2.4rem] leading-[1.1] font-medium tracking-[-0.045em]">{article.title}</h1>
        {article.excerpt ? <p className="mt-5 text-lg leading-8 text-black/60">{article.excerpt}</p> : null}
        <div className="mt-10">
          <MarkdownBody source={article.body} />
        </div>
      </article>
    </>
  );
}

export default function PreviewPage(props: PageProps<"/admin/preview">) {
  return (
    <Suspense fallback={<Loading />}>
      <AdminGate>
        <Preview searchParams={props.searchParams} />
      </AdminGate>
    </Suspense>
  );
}
