import { msg } from "@/i18n";
import type { Snack, Trick } from "@/lib/game/care";

export const SNACK_NAME: Record<Snack, string> = { pandesal: msg("Pandesal"), pinya: msg("Pineapple"), angko: msg("Angko"), pili: msg("Pili"), buko: msg("Buko") };
/** Where each snack comes from, so a craving is also a reason to go somewhere. */
export const SNACK_FROM: Record<Snack, string> = {
  pandesal: msg("from cafés"), pinya: msg("from trips and shows"), angko: msg("from places to eat"), pili: msg("from shops, arts and nights out"), buko: msg("from beaches, nature and sports"),
};
export const TRICK_NAME: Record<Trick, string> = { wave: msg("Wave"), spin: msg("Spin"), budots: msg("Budots"), mano: msg("Mano po") };
