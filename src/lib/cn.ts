import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Teach tailwind-merge about LIBO's custom typography utilities so they aren't treated as text colours.
const twMerge = extendTailwindMerge<"libo-type">({ extend: { classGroups: { "libo-type": ["t-display", "t-heading", "t-subheading", "t-body", "t-caption", "t-button", "t-badge"] } } });

/** Compose class names; later classes win conflicts (e.g. a passed bg-dark overrides a default bg-surface). */
export const cn = (...v: ClassValue[]) => twMerge(clsx(v));
