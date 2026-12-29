export interface Analytics {
  days: number;
  totals: { profileViews: number; mapImpressions: number; discoveries: number; checkins: number; uniqueVisitors: number; repeatVisitors: number; kinInteractions: number; kinCollectors: number; rewardsUnlocked: number; rewardsRedeemed: number; questsCompleted: number; eventParticipation: number };
  /** `fresh`: people who came for the very first time that day. */
  series: { date: string; checkins: number; fresh: number }[];
}

export interface ManageDTO {
  id: string; slug: string; name: string; tagline: string | null; description: string; status: string; statusReason: string | null; publishedAt: string | null;
  phone: string | null; website: string | null; email: string | null; priceLevel: number; avgSpendCents: number | null; joinsSeason: boolean; tags: string[]; cuisine: string[]; socialLinks: Record<string, string>;
  category: { name: string; slug: string }; city: { name: string }; neighborhood: { name: string } | null;
  locations: { id: string; address: string; lat: number; lng: number; radiusM: number }[];
  hours: { dayOfWeek: number; openMin: number; closeMin: number }[];
  media: { id: string; kind: string; url: string; thumbnailUrl: string | null; alt: string }[];
  kinSpecies: { id: string; name: string; personality: string; lore: string; rarity: string; templateKey: string | null; maxLevel: number; evolutions: { stage: number; name: string; minLevel: number; artworkKey: string }[]; _count: { userKins: number } }[];
  rewards: { id: string; title: string; description: string; terms: string; requirement: { type: string; level?: number; count?: number }; inventory: number | null; costCents: number | null; redeemedCount: number; isActive: boolean; resetsKin: boolean; expiresAt: string | null }[];
  quests: { id: string; title: string; description: string; requirements: { count?: number }[]; reward: { xp?: number }; endsAt: string | null; isActive: boolean }[];
  events: { id: string; name: string; startsAt: string; endsAt: string; capacity: number | null; _count: { participations: number } }[];
}
