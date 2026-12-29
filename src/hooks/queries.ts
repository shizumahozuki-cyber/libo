"use client";
import { useQuery } from "@tanstack/react-query";
import { api, qs } from "@/lib/api";
import type { BusinessDetailDTO, BusinessSummaryDTO, CareDTO, EventDTO, FriendsDTO, KinSpeciesDTO, MeDTO, PantryDTO, RewardDTO, SeasonDTO, UserKinProgressDTO } from "@/types/dto";

export interface MetaDTO {
  categories: { slug: string; name: string; icon: string; color: string }[];
  cities: { slug: string; name: string; lat: number; lng: number; neighborhoods: { slug: string; name: string; lat: number; lng: number }[] }[];
  auth: { google: boolean; apple: boolean };
  demoMode: boolean;
  /** The season that is on, if any. */
  season: SeasonDTO | null;
}

export const useMeta = () => useQuery({ queryKey: ["meta"], queryFn: () => api<MetaDTO>("/api/meta"), staleTime: 5 * 60_000 });
export const useMe = () => useQuery({ queryKey: ["me"], queryFn: () => api<MeDTO>("/api/me") });

export const useBusiness = (slug: string, origin: { lat: number; lng: number } | null) =>
  useQuery({ queryKey: ["business", slug], queryFn: () => api<BusinessDetailDTO>(`/api/businesses/${slug}${qs({ lat: origin?.lat, lng: origin?.lng })}`) });

export interface ExploreDTO { sections: { key: string; title: string; subtitle: string; items: BusinessSummaryDTO[] }[]; weekend: EventDTO[] }
export const useExplore = (origin: { lat: number; lng: number } | null) =>
  useQuery({ queryKey: ["explore", origin ? `${origin.lat.toFixed(2)},${origin.lng.toFixed(2)}` : "none"], queryFn: () => api<ExploreDTO>(`/api/explore${qs({ lat: origin?.lat, lng: origin?.lng })}`) });

export interface CollectionDTO { entries: { species: KinSpeciesDTO; owned: UserKinProgressDTO | null }[]; owned: number; total: number }
export const useCollection = () => useQuery({ queryKey: ["kins"], queryFn: () => api<CollectionDTO>("/api/kins") });

export interface KinDetailDTO {
  species: KinSpeciesDTO;
  progress: UserKinProgressDTO;
  evolutionRecord: { cycle: number; completedAt: string; visits: number }[];
  visits: { id: string; at: string; kinXp: number; business: { name: string; slug: string } }[];
  rewards: RewardDTO[];
  care: CareDTO;
  snacks: PantryDTO;
}
export const useKin = (id: string) => useQuery({ queryKey: ["kin", id], queryFn: () => api<KinDetailDTO>(`/api/kins/${id}`), enabled: Boolean(id) });

export interface QuestDTO {
  id: string; slug: string; title: string; description: string; type: string; business: { id: string; name: string; slug: string } | null; endsAt: string | null;
  status: "IN_PROGRESS" | "COMPLETED" | "CLAIMED"; ratio: number; requirements: { label: string; current: number; target: number }[];
  reward: { xp: number; label: string | null; rewardTitle: string | null; kinName: string | null; kinArt: string | null };
  /** Slug of the season it belongs to. */
  season: string | null;
}
export const useQuests = () => useQuery({ queryKey: ["quests"], queryFn: () => api<{ quests: QuestDTO[] }>("/api/quests") });

export const useFriends = () => useQuery({ queryKey: ["friends"], queryFn: () => api<FriendsDTO>("/api/friends") });

export interface EntitlementDTO { id: string; status: string; cycle: number; unlockedAt: string; expiresAt: string | null; redeemedAt: string | null; reward: RewardDTO }
export interface RewardsDTO { available: EntitlementDTO[]; history: EntitlementDTO[]; locked: { reward: RewardDTO; requirement: string; progress: { label: string; current: number; target: number }[] }[] }
export const useRewards = () => useQuery({ queryKey: ["rewards"], queryFn: () => api<RewardsDTO>("/api/rewards") });
