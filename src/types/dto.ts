/** API data contracts shared by route handlers and the client. Dates are ISO strings. */

export type RarityDTO = "COMMON" | "UNCOMMON" | "RARE" | "EPIC" | "LEGENDARY" | "LIMITED";

export interface CategoryDTO {
  slug: string;
  name: string;
  icon: string;
  color: string;
}

export interface KinBadgeDTO {
  slug: string;
  name: string;
  rarity: RarityDTO;
  artworkKey: string;
}

export interface BusinessSummaryDTO {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  category: CategoryDTO;
  neighborhood: string | null;
  city: string;
  lat: number;
  lng: number;
  distanceM: number | null;
  rating: number | null;
  reviewCount: number;
  coverUrl: string | null;
  thumbUrl: string | null;
  priceLevel: number;
  kin: KinBadgeDTO | null;
  rewardTitle: string | null;
  hasQuest: boolean;
  hasEvent: boolean;
  isNew: boolean;
  isHiddenGem: boolean;
  isOpenNow: boolean;
  visited: boolean;
}

export interface MediaDTO {
  id: string;
  kind: "COVER" | "LOGO" | "GALLERY" | "INTERIOR" | "EXTERIOR" | "MENU" | "VIDEO" | "PANORAMA";
  url: string;
  thumbnailUrl: string | null;
  alt: string;
  width: number | null;
  height: number | null;
}

export interface KinEvolutionDTO {
  stage: number;
  name: string;
  minLevel: number;
  artworkKey: string;
  description: string;
}

export interface KinAbilityDTO {
  name: string;
  description: string;
  comingSoon: boolean;
}

export interface KinSpeciesDTO {
  id: string;
  slug: string;
  name: string;
  title: string;
  rarity: RarityDTO;
  personality: string;
  lore: string;
  maxLevel: number;
  ability: KinAbilityDTO;
  evolutions: KinEvolutionDTO[];
  business: { id: string; slug: string; name: string } | null;
  category: string | null;
}

export interface UserKinProgressDTO {
  id: string;
  level: number;
  xp: number;
  stage: number;
  cycle: number;
  status: "ACTIVE" | "MAXED" | "RESET";
  visits: number;
  ratio: number;
  xpToNext: number;
  isActiveCompanion: boolean;
  obtainedAt: string;
}

export interface RewardDTO {
  id: string;
  title: string;
  description: string;
  terms: string;
  requirement: string;
  imageUrl: string | null;
  expiresAt: string | null;
  remaining: number | null;
  business: { id: string; slug: string; name: string } | null;
  kin: { slug: string; name: string } | null;
  resetsKin: boolean;
}

export interface EventDTO {
  id: string;
  name: string;
  description: string;
  startsAt: string;
  endsAt: string;
  address: string;
  lat: number;
  lng: number;
  imageUrl: string | null;
  capacity: number | null;
  going: number;
  business: { slug: string; name: string } | null;
}

export interface BusinessDetailDTO extends BusinessSummaryDTO {
  description: string;
  address: string;
  phone: string | null;
  website: string | null;
  email: string | null;
  socialLinks: Record<string, string>;
  cuisine: string[];
  tags: string[];
  logoUrl: string | null;
  media: MediaDTO[];
  hours: { dayOfWeek: number; openMin: number; closeMin: number }[];
  menu: { id: string; name: string; description: string | null; priceCents: number | null; section: string; isSignature: boolean }[];
  kinSpecies: KinSpeciesDTO | null;
  rewards: RewardDTO[];
  quests: { id: string; title: string; description: string; xp: number }[];
  events: EventDTO[];
  reviews: { id: string; rating: number; body: string; author: string; createdAt: string }[];
  geofenceRadiusM: number;
  me: null | {
    visits: number;
    saved: boolean;
    lastCheckInAt: string | null;
    cooldownEndsAt: string | null;
    kin: UserKinProgressDTO | null;
  };
}

export interface LevelDTO {
  level: number;
  totalXp: number;
  xpIntoLevel: number;
  xpToNext: number;
  nextLevelXp: number | null;
  ratio: number;
  title: string;
}

export interface MeDTO {
  id: string;
  email: string;
  role: string;
  emailVerified: boolean;
  isDemo: boolean;
  profile: {
    username: string;
    displayName: string;
    avatarUrl: string | null;
    bio: string | null;
    city: { slug: string; name: string } | null;
    interests: string[];
    onboarded: boolean;
    privacy: {
      visibility: "PUBLIC" | "FOLLOWERS" | "PRIVATE";
      shareActivity: boolean;
      allowFriendRequests: boolean;
      personalizedRecs: boolean;
      locationEnabled: boolean;
      notificationsEnabled: boolean;
    };
  };
  level: LevelDTO;
  streak: { current: number; longest: number };
  activeKin: null | { id: string; name: string; stageName: string; artworkKey: string; level: number; rarity: RarityDTO };
  stats: { placesVisited: number; kinsCollected: number; badges: number; rewardsRedeemed: number; checkins: number; neighborhoods: number; followers: number; following: number };
  unreadNotifications: number;
  businesses: { id: string; slug: string; name: string; status: string }[];
}
