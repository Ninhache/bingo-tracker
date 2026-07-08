import type { InputHTMLAttributes } from "react";

/**
 * Champ texte « bubble » : mêmes contours épais que les boutons, le focus
 * passe le cadre en lime (--primary). Présentation pure, aucune logique.
 * @param className classes additionnelles (largeur, typographie).
 */
export function Input({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`h-12 rounded-2xl border-[3px] border-outline bg-surface px-4 text-ink outline-none placeholder:text-muted/60 focus:border-primary ${className}`}
      {...props}
    />
  );
}
