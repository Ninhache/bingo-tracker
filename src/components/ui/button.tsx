import type { ButtonHTMLAttributes } from "react";
import { BUBBLE_PRESS, BUBBLE_VARIANTS, type BubbleVariant } from "./bubble";

/**
 * Bouton « bubble » de la DA Gartic Phone — présentation pure, aucune logique.
 * @param variant intention visuelle : `primary` (lime), `neutral` (violet)
 *   ou `danger` (rose) ; `neutral` par défaut.
 * @param className classes additionnelles (dimensions, typographie) ; ne pas
 *   y redéfinir fond/bordure/ombre — c'est le rôle de `variant`.
 */
export function Button({
  variant = "neutral",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BubbleVariant }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 font-bold disabled:pointer-events-none disabled:opacity-50 ${BUBBLE_PRESS} ${BUBBLE_VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
