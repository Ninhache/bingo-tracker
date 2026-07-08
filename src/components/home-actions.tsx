"use client";

import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";
import { CODE_LENGTH } from "@/lib/codes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * Actions de la home pour un utilisateur identifié :
 * créer une partie (POST /api/sessions) ou en rejoindre une par code
 * (simple navigation vers /s/[code] — la page fait le lien).
 */
export function HomeActions() {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function createGame() {
    if (creating) return;
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/sessions", { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error?.message ?? "Impossible de créer la partie, réessaie.");
        setCreating(false);
        return;
      }
      const { code: newCode } = (await res.json()) as { code: string };
      router.push(`/s/${newCode}`);
    } catch {
      setError("Connexion impossible, réessaie.");
      setCreating(false);
    }
  }

  function joinGame(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (cleaned.length > 0) router.push(`/s/${encodeURIComponent(cleaned)}`);
  }

  return (
    <section aria-label="Créer ou rejoindre une partie" className="flex flex-col gap-4">
      <Button
        type="button"
        variant="primary"
        onClick={createGame}
        disabled={creating}
        className="h-14 text-lg"
      >
        {creating ? "Création…" : "Nouvelle partie"}
      </Button>
      <form onSubmit={joinGame} className="flex gap-2">
        <label htmlFor="join-code" className="sr-only">
          Code de la partie à rejoindre
        </label>
        <Input
          id="join-code"
          name="code"
          type="text"
          inputMode="text"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          maxLength={CODE_LENGTH}
          placeholder="CODE"
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          className="min-w-0 flex-1 font-mono text-lg tracking-[0.2em]"
        />
        <Button
          type="submit"
          disabled={code.trim().length === 0}
          className="h-12 shrink-0 px-5 text-sm"
        >
          Rejoindre
        </Button>
      </form>
      {error && (
        <p role="alert" className="text-sm text-danger-soft">
          {error}
        </p>
      )}
    </section>
  );
}
