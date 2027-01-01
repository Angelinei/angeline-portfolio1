import { Suspense } from "react";
import { AdminGate, Loading } from "../gate";
import { ArticleForm } from "../article-form";

export default function NewArticlePage() {
  return (
    <Suspense fallback={<Loading />}>
      <AdminGate>
        <ArticleForm />
      </AdminGate>
    </Suspense>
  );
}
