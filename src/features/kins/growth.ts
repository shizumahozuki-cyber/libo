import type { T } from "@/i18n";
import { DEFAULT_GAME_CONFIG } from "@/lib/game/config";
import { kinXpRequiredForLevel } from "@/lib/game/kin";
import type { KinSpeciesDTO, UserKinProgressDTO } from "@/types/dto";

/** How far along a Kin is, said in visits: nobody counts bond XP. */
export function growthLine(t: T, species: Pick<KinSpeciesDTO, "evolutions" | "business">, p: Pick<UserKinProgressDTO, "stage" | "xp" | "status">, hasReward: boolean): string {
  if (p.status === "MAXED") return hasReward ? t("Fully grown! Your reward is waiting.") : t("Fully grown!");
  const next = species.evolutions.find((e) => e.stage === p.stage + 1);
  if (!next) return t("Its last form. Almost at the top!");
  const cfg = DEFAULT_GAME_CONFIG.kin;
  const n = Math.max(1, Math.ceil((kinXpRequiredForLevel(next.minLevel, cfg) - p.xp) / cfg.xpPerVisit));
  return t(n === 1 ? "One more visit and it evolves." : "About {n} more visits and it evolves.", { n });
}
