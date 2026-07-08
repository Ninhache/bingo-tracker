"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  MAX_CLASSIC_NUMBER,
  MAX_NUMBER,
  MIN_NUMBER,
  MIN_STAR_NUMBER,
  isStarNumber,
} from "@/lib/bingo";
import type { SessionState } from "@/lib/session-state";
import { StarFace } from "@/components/doodles/star-face";
import { BUBBLE_CARD, BUBBLE_PRESS, BUBBLE_VARIANTS } from "@/components/ui/bubble";
import { Button } from "@/components/ui/button";

/** Cadence de synchro entre téléphones (spec §4). */
const POLL_INTERVAL_MS = 2000;
/** Fenêtre du 2ᵉ tap de confirmation (retrait, nouvelle partie). */
const CONFIRM_WINDOW_MS = 3000;
/** Durée d'affichage des messages transitoires. */
const TOAST_MS = 4000;
/** Nombre de numéros précédents affichés à côté du dernier sorti. */
const RECENT_TRAIL_COUNT = 4;

const CLASSIC_NUMBERS = Array.from(
  { length: MAX_CLASSIC_NUMBER - MIN_NUMBER + 1 },
  (_, i) => MIN_NUMBER + i,
);
const STAR_NUMBERS = Array.from(
  { length: MAX_NUMBER - MIN_STAR_NUMBER + 1 },
  (_, i) => MIN_STAR_NUMBER + i,
);

type View = "grid" | "order";

/** Rend un numéro avec son marqueur étoile éventuel (repère non-couleur). */
function formatNumber(n: number): string {
  return isStarNumber(n) ? `★${n}` : String(n);
}

/** Copie via un textarea éphémère — seul chemin qui marche partout. */
function legacyCopy(text: string): void {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
}

/**
 * Le plateau de jeu — spec §4. Tous les membres peuvent cocher/décocher :
 * l'état vient du serveur (rendu initial) puis se synchronise par polling.
 */
export function Board({ initialState }: { initialState: SessionState }) {
  const router = useRouter();
  const code = initialState.code;
  const [state, setState] = useState(initialState);
  const [view, setView] = useState<View>("grid");
  const [armedRemove, setArmedRemove] = useState<number | null>(null);
  const [confirmNewGame, setConfirmNewGame] = useState(false);
  const [creating, setCreating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(null), TOAST_MS);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`/api/sessions/${code}`, { cache: "no-store" });
      if (res.ok) setState(await res.json());
    } catch {
      // réseau de salle instable : le prochain tick réessaiera
    }
  }, [code]);

  useEffect(() => {
    const id = setInterval(() => {
      if (!document.hidden) refresh();
    }, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [refresh]);

  // Les confirmations à 2 taps expirent seules.
  useEffect(() => {
    if (armedRemove === null) return;
    const id = setTimeout(() => setArmedRemove(null), CONFIRM_WINDOW_MS);
    return () => clearTimeout(id);
  }, [armedRemove]);

  useEffect(() => {
    if (!confirmNewGame) return;
    const id = setTimeout(() => setConfirmNewGame(false), CONFIRM_WINDOW_MS);
    return () => clearTimeout(id);
  }, [confirmNewGame]);

  const drawnNumbers = useMemo(
    () => new Set(state.draws.map((d) => d.number)),
    [state.draws],
  );
  const recentFirst = useMemo(
    () => [...state.draws].sort((a, b) => b.drawnAt.localeCompare(a.drawnAt)),
    [state.draws],
  );
  const lastDraw = recentFirst[0] ?? null;

  const addDraw = useCallback(
    async (number: number) => {
      // Optimiste : le caller voit son tap immédiatement, le polling recale.
      setState((s) => ({
        ...s,
        draws: [...s.draws, { number, drawnAt: new Date().toISOString() }],
      }));
      try {
        const res = await fetch(`/api/sessions/${code}/draws`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ number }),
        });
        // 409 = déjà noté par quelqu'un d'autre : l'état optimiste est déjà juste.
        if (!res.ok && res.status !== 409) {
          showToast("Le numéro n'a pas pu être noté, réessaie.");
        }
      } catch {
        showToast("Connexion perdue — le numéro n'est pas noté.");
      }
      refresh();
    },
    [code, refresh, showToast],
  );

  const removeDraw = useCallback(
    async (number: number) => {
      setState((s) => ({ ...s, draws: s.draws.filter((d) => d.number !== number) }));
      try {
        const res = await fetch(`/api/sessions/${code}/draws`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ number }),
        });
        // 404 = déjà retiré ailleurs : rien à signaler.
        if (!res.ok && res.status !== 404) {
          showToast("Le numéro n'a pas pu être retiré, réessaie.");
        }
      } catch {
        showToast("Connexion perdue — le numéro n'est pas retiré.");
      }
      refresh();
    },
    [code, refresh, showToast],
  );

  const handleNumberTap = useCallback(
    (number: number) => {
      if (!drawnNumbers.has(number)) {
        setArmedRemove(null);
        addDraw(number);
      } else if (armedRemove === number) {
        setArmedRemove(null);
        removeDraw(number);
      } else {
        // 1ᵉʳ tap sur un numéro noté : on arme la confirmation (anti-mistap).
        setArmedRemove(number);
      }
    },
    [drawnNumbers, armedRemove, addDraw, removeDraw],
  );

  const startNewGame = useCallback(async () => {
    if (!confirmNewGame) {
      setConfirmNewGame(true);
      return;
    }
    setConfirmNewGame(false);
    setCreating(true);
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fromCode: code }),
      });
      if (res.ok) {
        const { code: nextCode } = (await res.json()) as { code: string };
        router.push(`/s/${nextCode}`);
        return;
      }
      const data = await res.json().catch(() => null);
      showToast(data?.error?.message ?? "Impossible de créer la nouvelle partie.");
    } catch {
      showToast("Connexion impossible, réessaie.");
    }
    setCreating(false);
  }, [confirmNewGame, code, router, showToast]);

  const copyLink = useCallback(async () => {
    const url = window.location.href;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
      } else {
        // Fallback hors contexte sécurisé / API indisponible.
        legacyCopy(url);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // L'API moderne peut être refusée (permissions) même en contexte sécurisé.
      try {
        legacyCopy(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        showToast("Copie impossible sur ce navigateur.");
      }
    }
  }, [showToast]);

  const timeFormat = useMemo(
    () => new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }),
    [],
  );

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-5 px-4 py-6">
      {state.supersededByCode && (
        <div
          className={`flex items-center justify-between gap-3 px-4 py-3 ${BUBBLE_CARD} ${BUBBLE_VARIANTS.primary}`}
        >
          <p className="text-sm font-bold">Une nouvelle partie a été lancée.</p>
          <Button
            type="button"
            onClick={() => router.push(`/s/${state.supersededByCode}`)}
            className="h-11 shrink-0 px-4 text-sm"
          >
            Rejoindre
          </Button>
        </div>
      )}

      <header>
        {/* Le code EST le bouton de partage : un tap n'importe où copie le lien. */}
        <button
          type="button"
          onClick={copyLink}
          aria-label={`Copier le lien de la partie ${code}`}
          className={`flex min-h-16 w-full items-center justify-between gap-3 px-4 py-3 ${BUBBLE_PRESS} ${BUBBLE_VARIANTS.neutral}`}
        >
          <span className="flex flex-col items-start text-left">
            <span className="text-xs font-medium text-muted">Code de la partie</span>
            <span className="font-mono text-2xl font-semibold tracking-[0.2em] text-ink">
              {code}
            </span>
          </span>
          <span className={`shrink-0 text-sm ${copied ? "font-bold text-star" : "text-muted"}`}>
            {copied ? "Lien copié ✓" : "Copier le lien"}
          </span>
        </button>
      </header>

      <section
        aria-label="Dernier numéro sorti"
        className={`px-4 py-5 text-center ${BUBBLE_CARD} bg-surface`}
      >
        {lastDraw ? (
          <div className="flex flex-wrap items-end justify-center gap-x-6 gap-y-2">
            {isStarNumber(lastDraw.number) && (
              <StarFace className="h-14 w-14 self-center" />
            )}
            <p
              className={`font-mono text-7xl font-semibold leading-none tabular-nums ${
                isStarNumber(lastDraw.number) ? "text-star" : "text-ink"
              }`}
            >
              {formatNumber(lastDraw.number)}
            </p>
            {recentFirst.length > 1 && (
              <p className="pb-1 font-mono text-lg text-muted tabular-nums">
                {recentFirst
                  .slice(1, 1 + RECENT_TRAIL_COUNT)
                  .map((d) => formatNumber(d.number))
                  .join(" · ")}
              </p>
            )}
          </div>
        ) : (
          <p className="text-lg text-muted">
            Aucun numéro sorti — tape le premier dès qu&apos;il tombe.
          </p>
        )}
        <p className="mt-3 text-xs text-muted">
          {state.draws.length}/{MAX_NUMBER} tirés · avec{" "}
          {state.members.map((m) => m.name).join(", ")}
        </p>
      </section>

      <div
        role="group"
        aria-label="Choix de la vue"
        className={`grid grid-cols-2 gap-1 p-1 ${BUBBLE_CARD} bg-surface`}
      >
        <button
          type="button"
          onClick={() => setView("grid")}
          aria-pressed={view === "grid"}
          className={`h-11 rounded-xl text-sm font-bold transition-colors duration-150 ${
            view === "grid" ? "bg-primary text-primary-ink" : "text-muted"
          }`}
        >
          Grille
        </button>
        <button
          type="button"
          onClick={() => setView("order")}
          aria-pressed={view === "order"}
          className={`h-11 rounded-xl text-sm font-bold transition-colors duration-150 ${
            view === "order" ? "bg-primary text-primary-ink" : "text-muted"
          }`}
        >
          Ordre de sortie
        </button>
      </div>

      {view === "grid" ? (
        <section aria-label="Grille des numéros" className="flex flex-col gap-5">
          <NumberGrid
            numbers={CLASSIC_NUMBERS}
            drawn={drawnNumbers}
            armed={armedRemove}
            onTap={handleNumberTap}
          />
          <div>
            <h2 className="mb-2 text-sm font-bold text-star-dim">
              ★ Étoiles ({MIN_STAR_NUMBER}–{MAX_NUMBER})
            </h2>
            <NumberGrid
              numbers={STAR_NUMBERS}
              drawn={drawnNumbers}
              armed={armedRemove}
              onTap={handleNumberTap}
              star
            />
          </div>
          <p className="text-center text-xs text-muted">
            Tape un numéro pour le noter · re-tape un numéro noté pour le retirer
          </p>
        </section>
      ) : (
        <section aria-label="Numéros dans l'ordre de sortie">
          {recentFirst.length === 0 ? (
            <p className="py-8 text-center text-muted">Rien encore.</p>
          ) : (
            <ol className="flex flex-col gap-2">
              {recentFirst.map((draw) => {
                const isArmed = armedRemove === draw.number;
                return (
                  <li key={draw.number}>
                    <button
                      type="button"
                      onClick={() => handleNumberTap(draw.number)}
                      className={`flex h-14 w-full items-center justify-between px-4 ${BUBBLE_PRESS} ${
                        isArmed ? BUBBLE_VARIANTS.danger : BUBBLE_VARIANTS.neutral
                      }`}
                    >
                      <span
                        className={`font-mono text-2xl font-semibold tabular-nums ${
                          !isArmed && isStarNumber(draw.number) ? "text-star" : ""
                        }`}
                      >
                        {formatNumber(draw.number)}
                      </span>
                      <span className={`text-sm ${isArmed ? "text-danger-ink" : "text-muted"}`}>
                        {isArmed ? "Retirer ?" : timeFormat.format(new Date(draw.drawnAt))}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      )}

      <footer className="mt-auto pt-4">
        <Button
          type="button"
          onClick={startNewGame}
          disabled={creating}
          variant={confirmNewGame ? "danger" : "neutral"}
          className="h-12 w-full text-sm"
        >
          {creating
            ? "Création…"
            : confirmNewGame
              ? "Confirmer — nouvelle grille, nouveau code"
              : "Nouvelle partie"}
        </Button>
      </footer>

      {toast && (
        <p
          role="alert"
          className={`fixed inset-x-4 bottom-4 px-4 py-3 text-center text-sm font-bold ${BUBBLE_CARD} ${BUBBLE_VARIANTS.danger}`}
        >
          {toast}
        </p>
      )}
    </main>
  );
}

/**
 * Grille tactile de numéros. Cibles ≥ 48 px (PRODUCT.md) ; l'état armé
 * (confirmation de retrait) prime visuellement sur l'état coché.
 */
function NumberGrid({
  numbers,
  drawn,
  armed,
  onTap,
  star = false,
}: {
  numbers: number[];
  drawn: Set<number>;
  armed: number | null;
  onTap: (n: number) => void;
  star?: boolean;
}) {
  return (
    <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
      {numbers.map((n) => {
        const isDrawn = drawn.has(n);
        const isArmed = armed === n;
        // Cases non tirées : contour discret ; tirées/armées : sticker plein
        // (contour net + ombre dure) — version allégée de la recette bubble
        // pour ne pas surcharger 89 cases sur un écran de 320 px.
        let look = "border-outline/40 bg-surface text-muted active:bg-raised";
        if (isArmed)
          look =
            "border-outline bg-danger text-danger-ink shadow-[2px_2px_0_0_var(--outline)]";
        else if (isDrawn)
          look = star
            ? "border-outline bg-star text-star-ink shadow-[2px_2px_0_0_var(--outline)]"
            : "border-outline bg-primary text-primary-ink shadow-[2px_2px_0_0_var(--outline)]";
        else if (star) look = "border-outline/40 bg-surface text-star-dim active:bg-raised";
        return (
          <button
            key={n}
            type="button"
            onClick={() => onTap(n)}
            aria-pressed={isDrawn}
            aria-label={
              isArmed
                ? `Retirer le ${n} ?`
                : isDrawn
                  ? `${n} sorti — taper pour retirer`
                  : `Noter le ${n}`
            }
            className={`flex min-h-12 items-center justify-center rounded-xl border-2 font-mono text-xl font-semibold tabular-nums transition-colors duration-150 ${look}`}
          >
            {n}
          </button>
        );
      })}
    </div>
  );
}
