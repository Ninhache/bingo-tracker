"use client";

import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";
import { MAX_NAME_LENGTH } from "@/lib/bingo";

/**
 * Formulaire d'identité légère : un prénom → POST /api/me → cookie signé,
 * puis rafraîchissement du rendu serveur.
 * @param joinCode code de la session à rejoindre dans la foulée (page /s/[code])
 */
export function NameForm({ joinCode }: { joinCode?: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/me", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, joinCode }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error?.message ?? "Une erreur est survenue, réessaie.");
        setSubmitting(false);
        return;
      }
      router.refresh();
    } catch {
      setError("Connexion impossible, réessaie.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-sm flex-col gap-3">
      <label htmlFor="name" className="text-sm text-muted">
        Ton prénom
      </label>
      <input
        id="name"
        name="name"
        type="text"
        autoComplete="given-name"
        maxLength={MAX_NAME_LENGTH}
        required
        autoFocus
        value={name}
        onChange={(event) => setName(event.target.value)}
        className="h-12 rounded-lg border border-edge bg-surface px-4 text-lg text-ink outline-none focus:border-primary"
      />
      <button
        type="submit"
        disabled={submitting || name.trim().length === 0}
        className="h-12 rounded-lg bg-primary font-medium text-primary-ink transition-colors duration-150 disabled:opacity-50"
      >
        {submitting ? "Un instant…" : joinCode ? "Rejoindre la partie" : "C'est parti"}
      </button>
      {error && (
        <p role="alert" className="text-sm text-danger-soft">
          {error}
        </p>
      )}
    </form>
  );
}
