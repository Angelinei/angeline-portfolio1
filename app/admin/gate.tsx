import type { ReactNode } from "react";
import { adminConfigured, isAdmin } from "../../lib/admin-auth";
import { articlesConfigured } from "../../lib/articles-db";
import { LoginForm } from "./login-form";

function Setup({ missing }: { missing: string[] }) {
  return (
    <div className="mx-auto mt-16 max-w-xl rounded-[22px] border border-black/10 bg-white p-7 text-sm leading-7 text-black/75">
      <h1 className="mb-3 text-2xl font-medium tracking-[-0.03em] text-[#20201E]">L&apos;admin n&apos;est pas encore branché</h1>
      <p>Il manque ces variables d&apos;environnement sur Vercel (Settings → Environment Variables), puis un redéploiement :</p>
      <ul className="my-4 list-disc pl-5">
        {missing.map((name) => (
          <li key={name}>
            <code className="rounded bg-black/5 px-1.5 py-0.5">{name}</code>
          </li>
        ))}
      </ul>
      <p>Le mot de passe doit faire au moins 12 caractères.</p>
    </div>
  );
}

/** Shows its children only to a signed-in admin; otherwise the setup note or the login form. */
export async function AdminGate({ children }: { children: ReactNode }) {
  const missing = [
    ...(adminConfigured() ? [] : ["ADMIN_PASSWORD"]),
    ...(articlesConfigured() ? [] : ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"]),
  ];
  if (missing.length) return <Setup missing={missing} />;
  if (!(await isAdmin())) return <LoginForm />;
  return <>{children}</>;
}

export function Loading() {
  return <p className="mt-16 text-sm text-black/50">Chargement…</p>;
}
