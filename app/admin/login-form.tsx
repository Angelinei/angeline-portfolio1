"use client";

import { useActionState } from "react";
import { login, type FormState } from "./actions";
import { field, primary } from "./styles";

export function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(login, {});
  return (
    <form action={action} className="mx-auto mt-16 grid w-full max-w-sm gap-4 rounded-[22px] border border-black/10 bg-white p-7">
      <h1 className="text-2xl font-medium tracking-[-0.03em]">Admin</h1>
      <label className="grid gap-2 text-sm text-black/70">
        Mot de passe
        <input name="password" type="password" autoComplete="current-password" required autoFocus className={field} />
      </label>
      {state.error ? (
        <p role="alert" className="text-sm text-[#B3261E]">
          {state.error}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className={primary}>
        {pending ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
