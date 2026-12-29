import { msg } from "@/i18n/translate";
import type { KinAbility } from "./game/kin";

/**
 * Predefined Kin templates businesses can adopt (MVP — no custom art generation).
 * Each template maps to original LIBO artwork keyed by `art` (see features/kins/art).
 * Abilities are pre-balanced; businesses can rename but not tune numbers.
 */
export interface KinTemplate {
  key: string;
  label: string;
  art: string;
  categories: string[];
  defaultName: string;
  personality: string;
  stages: { name: string; minLevel: number; description: string }[];
  ability: KinAbility;
}

export const KIN_TEMPLATES: KinTemplate[] = [
  {
    key: "brew",
    label: msg("Coffee companion"),
    art: "bigbrew",
    categories: ["coffee"],
    defaultName: "Bigbrew",
    personality: "Chill, warm and always knows the best spots in town.",
    stages: [
      { name: "Beanie Brew", minLevel: 1, description: "A fresh little cup with big dreams." },
      { name: "Café Supremo", minLevel: 5, description: "Shades on, mustache curled, brewing confidence." },
      { name: "Barista King", minLevel: 10, description: "Crowned ruler of the perfect pour." },
    ],
    ability: { type: "category_xp_bonus", name: "Brew Boost", description: "Earn 20% bonus XP at coffee shops.", categories: ["coffee"], percent: 20, maxPerCheckin: 30 },
  },
  {
    key: "askal",
    label: msg("Street-smart pup"),
    art: "askal",
    categories: ["food", "lifestyle", "family"],
    defaultName: "Askal",
    personality: "Loyal, scrappy and nose-first into every new street.",
    stages: [
      { name: "Tuta", minLevel: 1, description: "A tiny pup with a big appetite for adventure." },
      { name: "Askal", minLevel: 5, description: "Knows every eskinita by smell." },
      { name: "Bantay", minLevel: 10, description: "Guardian of the barangay." },
    ],
    ability: { type: "discovery_bonus", name: "Wanderer", description: "Earn 25% bonus XP when you discover a new place.", percent: 25, maxPerCheckin: 40 },
  },
  {
    key: "maya",
    label: msg("City songbird"),
    art: "maya",
    categories: ["arts", "shopping", "lifestyle"],
    defaultName: "Maya",
    personality: "Cheerful, curious and always the first to spot something new.",
    stages: [
      { name: "Sisiw", minLevel: 1, description: "A fluffy chick learning its first song." },
      { name: "Maya", minLevel: 5, description: "Hops from rooftop to rooftop." },
      { name: "Maya Diwa", minLevel: 10, description: "Its song guides lost explorers home." },
    ],
    ability: { type: "collector_bonus", name: "Collector", description: "Earn 40 bonus XP whenever you collect a new Kin.", flatXp: 40 },
  },
  {
    key: "pawikan",
    label: msg("Gentle sea turtle"),
    art: "pawikan",
    categories: ["nature", "travel", "fitness"],
    defaultName: "Pawikan",
    personality: "Patient, calm and in it for the long journey.",
    stages: [
      { name: "Hatchling", minLevel: 1, description: "Just made it to the shore." },
      { name: "Pawikan", minLevel: 5, description: "Rides the warm currents." },
      { name: "Elder Pawikan", minLevel: 10, description: "Has seen every island twice." },
    ],
    ability: { type: "return_bonus", name: "Homecoming", description: "Earn 20% bonus XP when you return to places you love.", percent: 20, maxPerCheckin: 25 },
  },
  {
    key: "butiki",
    label: msg("Night-owl gecko"),
    art: "butiki",
    categories: ["nightlife", "entertainment", "gaming"],
    defaultName: "Butiki",
    personality: "Quick, clever and wide awake when the city lights come on.",
    stages: [
      { name: "Tiki", minLevel: 1, description: "Small enough to hide behind a menu." },
      { name: "Butiki", minLevel: 5, description: "Clicks its approval at every good playlist." },
      { name: "Tuko Lord", minLevel: 10, description: "Its call is the stuff of legend." },
    ],
    ability: { type: "category_xp_bonus", name: "Night Owl", description: "Earn 20% bonus XP at nightlife and entertainment spots.", categories: ["nightlife", "entertainment", "gaming"], percent: 20, maxPerCheckin: 30 },
  },
];

export const getTemplate = (key: string) => KIN_TEMPLATES.find((t) => t.key === key) ?? null;
