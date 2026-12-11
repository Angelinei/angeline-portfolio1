import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getArticle } from "../../../lib/articles-db";
import { AdminGate, Loading } from "../gate";
import { ArticleForm } from "../article-form";

async function Editor({ searchParams }: Pick<PageProps<"/admin/edit">, "searchParams">) {
  const { slug, saved } = await searchParams;
  const article = typeof slug === "string" ? await getArticle(slug) : undefined;
  if (!article) notFound();
  return <ArticleForm article={article} saved={saved === "1"} />;
}

export default function EditArticlePage(props: PageProps<"/admin/edit">) {
  return (
    <Suspense fallback={<Loading />}>
      <AdminGate>
        <Editor searchParams={props.searchParams} />
      </AdminGate>
    </Suspense>
  );
}
