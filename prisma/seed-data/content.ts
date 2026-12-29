/**
 * DEMO CONTENT — fictional businesses on real streets in Camarines Norte.
 * Positions sit on real building footprints; names were checked against public place data so
 * none matches a real business there. Landmarks (Rizal Monument, Bagasbas, the ports) are real.
 * Every row created from this file is marked isDemo = true. Never ship to production.
 */
import type { Snack } from "../../src/lib/game/care";
import type { KinAbility } from "../../src/lib/game/kin";
import type { RewardRequirement } from "../../src/lib/game/eligibility";
import type { QuestRequirement, QuestReward } from "../../src/lib/game/quests";
import type { BadgeCriteria } from "../../src/lib/game/badges";
import type { ScenePalette, SceneProp } from "./scenes";

export const CATEGORIES = [
  { slug: "coffee", name: "Coffee", icon: "coffee", color: "#8A5A3B" },
  { slug: "food", name: "Food", icon: "utensils", color: "#FF6B4A" },
  { slug: "shopping", name: "Shopping", icon: "bag", color: "#8B6CFF" },
  { slug: "entertainment", name: "Entertainment", icon: "ticket", color: "#FF7A24" },
  { slug: "fitness", name: "Fitness", icon: "dumbbell", color: "#43B7A5" },
  { slug: "travel", name: "Travel", icon: "compass", color: "#2E8BC0" },
  { slug: "arts", name: "Arts", icon: "palette", color: "#D9468F" },
  { slug: "nature", name: "Nature", icon: "leaf", color: "#3E9C5E" },
  { slug: "nightlife", name: "Nightlife", icon: "moon", color: "#5B47C9" },
  { slug: "family", name: "Family", icon: "users", color: "#F2A541" },
  { slug: "gaming", name: "Gaming", icon: "gamepad", color: "#7A4FE0" },
  { slug: "lifestyle", name: "Lifestyle", icon: "sparkles", color: "#E0607E" },
];

export const CITIES = [
  {
    slug: "daet", name: "Daet", lat: 14.1135, lng: 122.9556, passportGoal: 40,
    neighborhoods: [
      { slug: "centro", name: "Daet Centro", lat: 14.1142, lng: 122.9556 },
      { slug: "bagasbas", name: "Bagasbas", lat: 14.1355, lng: 122.9826 },
    ],
  },
  { slug: "mercedes", name: "Mercedes", lat: 14.1094, lng: 123.0098, passportGoal: 20, neighborhoods: [{ slug: "fish-port", name: "Mercedes Fish Port", lat: 14.1094, lng: 123.0105 }] },
  { slug: "vinzons", name: "Vinzons", lat: 14.1739, lng: 122.9076, passportGoal: 20, neighborhoods: [{ slug: "vinzons-town", name: "Vinzons Town", lat: 14.1735, lng: 122.9078 }] },
  { slug: "labo", name: "Labo", lat: 14.1543, lng: 122.8285, passportGoal: 20, neighborhoods: [{ slug: "labo-town", name: "Labo Town", lat: 14.1545, lng: 122.8283 }] },
  { slug: "paracale", name: "Paracale", lat: 14.2797, lng: 122.7875, passportGoal: 20, neighborhoods: [{ slug: "paracale-town", name: "Paracale Town", lat: 14.2798, lng: 122.7876 }] },
];

const P = {
  cafe: { wallA: "#FFE3C2", wallB: "#F6C79B", accent: "#8A5A3B", accent2: "#FF7A24", wood: "#B97A4E", dark: "#3B2620", glow: "#FFD27A" },
  cafeGreen: { wallA: "#E2F2E4", wallB: "#BFE3C9", accent: "#3E9C7E", accent2: "#FFC857", wood: "#C49464", dark: "#24382F", glow: "#FFE29A" },
  cafeDusk: { wallA: "#F3E1F0", wallB: "#D9C2E8", accent: "#8B6CFF", accent2: "#FF7A24", wood: "#A57452", dark: "#2E2138", glow: "#FFD27A" },
  food: { wallA: "#FFE0CF", wallB: "#FFB79A", accent: "#FF6B4A", accent2: "#FFC857", wood: "#A96B43", dark: "#3A2018", glow: "#FFE09A" },
  red: { wallA: "#FFD9CF", wallB: "#F4A28C", accent: "#C8362B", accent2: "#FFC857", wood: "#7A3B22", dark: "#2E1410", glow: "#FFD27A" },
  dessert: { wallA: "#FFE6F0", wallB: "#F9C4DA", accent: "#8B6CFF", accent2: "#FF6B4A", wood: "#D4A373", dark: "#3A2233", glow: "#FFF0A8" },
  night: { wallA: "#3D2E66", wallB: "#241B3D", accent: "#8B6CFF", accent2: "#FF6B4A", wood: "#5B3E2B", dark: "#140E22", glow: "#FF9FE0" },
  teal: { wallA: "#DDF4F0", wallB: "#A8E0D7", accent: "#43B7A5", accent2: "#FF7A24", wood: "#B98B5E", dark: "#1D3B36", glow: "#FFE29A" },
  heritage: { wallA: "#F4E2C4", wallB: "#DDBF8E", accent: "#9C5A2E", accent2: "#43B7A5", wood: "#8A5A3B", dark: "#3A2A1C", glow: "#FFD27A" },
  market: { wallA: "#FFF1C9", wallB: "#FFD98A", accent: "#43B7A5", accent2: "#FF6B4A", wood: "#B07A48", dark: "#3A2A14", glow: "#FFE7A3" },
  arcade: { wallA: "#2C2052", wallB: "#1A1236", accent: "#FF7A24", accent2: "#43B7A5", wood: "#4B3A6B", dark: "#0E0A1F", glow: "#7CF2E0" },
  clay: { wallA: "#F6E4D8", wallB: "#E6C3AB", accent: "#C0704A", accent2: "#43B7A5", wood: "#B5835A", dark: "#3A251A", glow: "#FFE0A8" },
  comic: { wallA: "#E6E9FF", wallB: "#C3C9F7", accent: "#FF6B4A", accent2: "#8B6CFF", wood: "#A97E5A", dark: "#22264A", glow: "#FFE29A" },
  book: { wallA: "#FFF1DE", wallB: "#F1D3AC", accent: "#D9468F", accent2: "#43B7A5", wood: "#9B6B45", dark: "#33241A", glow: "#FFD98A" },
} satisfies Record<string, ScenePalette>;

const h = (open: number, close: number, days = [0, 1, 2, 3, 4, 5, 6]) => days.map((d) => ({ dayOfWeek: d, openMin: open * 60, closeMin: close * 60 }));

export interface DemoBusiness {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: string;
  city: string;
  neighborhood: string;
  address: string;
  lat: number;
  lng: number;
  phone: string;
  website?: string;
  instagram?: string;
  priceLevel: number;
  tags: string[];
  cuisine?: string[];
  palette: ScenePalette;
  prop: SceneProp;
  hours: { dayOfWeek: number; openMin: number; closeMin: number }[];
  menu?: { name: string; description?: string; price?: number; section?: string; signature?: boolean }[];
  kin?: string;
  publishedDaysAgo: number;
  owner?: "moonlight";
}

export const BUSINESSES: DemoBusiness[] = [
  {
    slug: "moonlight-cafe", name: "Moonlight Café", tagline: "Slow coffee for late-night wanderers",
    description: "A warm little café a short walk across the river from the First Rizal Monument, pulling single-origin Benguet and Sagada beans until midnight. Moonlight is where Daet's night owls, students and musicians cross paths over a cup of something good. Home of Bigbrew.",
    category: "coffee", city: "daet", neighborhood: "centro", address: "Justo Lukban St, Daet, Camarines Norte", lat: 14.114509, lng: 122.955,
    phone: "+63 54 555 0128", website: "https://moonlightcafe.example.ph", instagram: "@moonlightcafe.daet", priceLevel: 2,
    tags: ["specialty coffee", "late night", "wifi", "pastries", "study spot"], palette: P.cafe, prop: "cups", hours: h(8, 24), kin: "bigbrew", publishedDaysAgo: 120, owner: "moonlight",
    menu: [
      { name: "Moonlight Signature", description: "Muscovado, sea salt cream, double shot of Benguet espresso", price: 16500, section: "Signature", signature: true },
      { name: "Pinya Cold Brew", description: "Cold brew topped with sweet Queen pineapple from Daet", price: 15000, section: "Signature" },
      { name: "Sagada Pour-Over", description: "Bright, floral, brewed to order", price: 14500, section: "Coffee" },
      { name: "Spanish Latte", price: 13500, section: "Coffee" },
      { name: "Kapeng Barako Americano", price: 9500, section: "Coffee" },
      { name: "Ube Cheese Pandesal", description: "Baked every afternoon", price: 6500, section: "Pastries" },
      { name: "Pili Tart", description: "Bicol pili nuts in buttery caramel", price: 5500, section: "Pastries" },
    ],
  },
  {
    slug: "sikat-roastery", name: "Sikat Roastery", tagline: "Philippine beans, roasted in the open",
    description: "Watch green Mt. Apo and Kalinga beans turn golden in the roaster at the centre of the room, then taste them side by side in a cupping flight.",
    category: "coffee", city: "daet", neighborhood: "centro", address: "Vinzons Ave, Daet, Camarines Norte", lat: 14.117748, lng: 122.953121,
    phone: "+63 54 555 0143", priceLevel: 2, tags: ["roastery", "cupping", "beans to go"], palette: P.cafe, prop: "cups", hours: h(7, 21), publishedDaysAgo: 18,
  },
  {
    slug: "pinyahan-halo-halo", name: "Pinyahan Halo-Halo", tagline: "Shaved ice with the sweetest pineapple around",
    description: "Leche flan, ube halaya, pinipig and a crown of Daet's famously sweet Queen pineapple, piled high and gone in minutes. The queue moves fast after school.",
    category: "food", city: "daet", neighborhood: "centro", address: "Governor Panotes Ave, Daet, Camarines Norte", lat: 14.115327, lng: 122.957173,
    phone: "+63 54 555 0118", priceLevel: 1, tags: ["dessert", "halo-halo", "pineapple", "family friendly"], cuisine: ["Filipino", "Dessert"], palette: P.dessert, prop: "dessert", hours: h(10, 21), publishedDaysAgo: 75,
    menu: [{ name: "Pinyahan Special", price: 11000, section: "Halo-Halo", signature: true }, { name: "Mais con Yelo", price: 6500, section: "Classics" }],
  },
  {
    slug: "lakbay-bookshop", name: "Lakbay Bookshop & Brew", tagline: "Second-hand stories, first-rate tea",
    description: "Two floors of second-hand books, Bikol poetry chapbooks and a reading nook with tea service. Open-mic poetry every first Friday.",
    category: "arts", city: "daet", neighborhood: "centro", address: "Vicente Basit St, Daet, Camarines Norte", lat: 14.114171, lng: 122.953611,
    phone: "+63 917 555 0161", priceLevel: 1, tags: ["books", "poetry", "tea", "quiet"], palette: P.book, prop: "books", hours: h(10, 21), kin: "maya", publishedDaysAgo: 180,
  },
  {
    slug: "arcade-tambayan", name: "Arcade Tambayan", tagline: "Retro cabinets, modern bragging rights",
    description: "Thirty restored arcade cabinets, rhythm games and a fighting-game corner with weekly tournaments. Tokens, cold drinks and very loud cheering.",
    category: "gaming", city: "daet", neighborhood: "centro", address: "Magallanes Ilaod St, Daet, Camarines Norte", lat: 14.112615, lng: 122.958247,
    phone: "+63 54 555 0168", priceLevel: 1, tags: ["arcade", "retro", "tournaments", "things to do"], palette: P.arcade, prop: "arcade", hours: h(12, 24), publishedDaysAgo: 60,
  },
  {
    slug: "bantayog-heritage-walks", name: "Bantayog Heritage Walks", tagline: "The story behind the very first Rizal Monument",
    description: "Small-group walks that begin at the First Rizal Monument, the oldest in the country, and wander through old Daet with a local storyteller. Lantern walks on weekends.",
    category: "travel", city: "daet", neighborhood: "centro", address: "Magallanes Iraya St, Daet, Camarines Norte (walks start at the First Rizal Monument)", lat: 14.112979, lng: 122.953452,
    phone: "+63 917 555 0142", website: "https://heritagewalks.example.ph", priceLevel: 1, tags: ["walking tour", "history", "heritage", "photography", "things to do"], palette: P.heritage, prop: "arches", hours: h(7, 21), kin: "sarimanok", publishedDaysAgo: 160,
  },
  {
    slug: "alon-surf-club", name: "Alon Surf Club", tagline: "First waves, sunrise runs, good people",
    description: "Beginner surf lessons on Bagasbas's friendly waves, a sunrise run club along the boulevard, and a shady deck for cooling down. First-timers are the favourite part.",
    category: "fitness", city: "daet", neighborhood: "bagasbas", address: "Pres. Corazon Aquino Blvd, Bagasbas, Daet, Camarines Norte", lat: 14.133383, lng: 122.984524,
    phone: "+63 917 555 0185", instagram: "@alonsurfclub", priceLevel: 2, tags: ["surfing", "run club", "lessons", "beach", "things to do"], palette: P.teal, prop: "plants", hours: h(5, 19), kin: "pawikan", publishedDaysAgo: 140,
  },
  {
    slug: "night-owl-bagasbas", name: "Night Owl Bagasbas", tagline: "Vinyl, calamansi sours and sea breeze",
    description: "A listening bar where the DJ only spins vinyl. Cocktails built on Filipino ingredients, from calamansi to Queen pineapple, on a deck facing the water.",
    category: "nightlife", city: "daet", neighborhood: "bagasbas", address: "Pres. Corazon Aquino Blvd, Bagasbas, Daet, Camarines Norte", lat: 14.136848, lng: 122.982439,
    phone: "+63 54 555 0132", priceLevel: 2, tags: ["cocktails", "vinyl", "beachfront", "live music"], palette: P.night, prop: "bottles", hours: [...h(18, 26, [2, 3, 4, 5, 6])], kin: "butiki", publishedDaysAgo: 95,
  },
  {
    slug: "greenhaus-plant-cafe", name: "Greenhaus Plant Café", tagline: "Coffee under a canopy",
    description: "A glasshouse café two blocks from the beach where every table sits under hanging monstera and pothos. Matcha, cold brew, and plant cuttings to take home.",
    category: "coffee", city: "daet", neighborhood: "bagasbas", address: "Ninoy Aquino Ave, Bagasbas, Daet, Camarines Norte", lat: 14.135072, lng: 122.979918,
    phone: "+63 54 555 0177", priceLevel: 2, tags: ["plants", "matcha", "brunch", "instagrammable"], palette: P.cafeGreen, prop: "plants", hours: h(8, 20), publishedDaysAgo: 40,
  },
  {
    slug: "mercedes-saturday-market", name: "Mercedes Saturday Market", tagline: "Fresh off the boats by sunrise",
    description: "Every Saturday the lanes by the fish port fill with the morning's catch, grilled tuna, kakanin and home cooks from all over the coast. Come hungry, bring a tote.",
    category: "food", city: "mercedes", neighborhood: "fish-port", address: "Near the fish port, Mercedes, Camarines Norte", lat: 14.109884, lng: 123.008546,
    phone: "+63 917 555 0110", priceLevel: 1, tags: ["market", "weekend", "street food", "seafood", "things to do"], cuisine: ["Filipino", "Street Food"], palette: P.market, prop: "stalls", hours: h(5, 13, [6]), kin: "butanding", publishedDaysAgo: 300,
  },
  {
    slug: "pantalan-grill", name: "Pantalan Grill", tagline: "From the boat to the coals",
    description: "Pick your fish from the ice, tell them how you like it, and watch the boats come in while it grills. The kinunot in coconut milk is worth the drive.",
    category: "food", city: "mercedes", neighborhood: "fish-port", address: "Briol St, Mercedes, Camarines Norte", lat: 14.10872, lng: 123.011893,
    phone: "+63 54 555 0166", priceLevel: 2, tags: ["seafood", "grill", "sea view", "family style"], cuisine: ["Bicolano", "Seafood"], palette: P.red, prop: "bowls", hours: h(10, 21), publishedDaysAgo: 200,
    menu: [{ name: "Grilled Tuna Belly", price: 28000, section: "From the Coals", signature: true }, { name: "Kinunot", description: "Flaked fish in coconut milk and malunggay", price: 19000, section: "Bicol Favourites" }, { name: "Sinigang na Hipon", price: 24000, section: "Soups" }],
  },
  {
    slug: "lola-nenas-kitchen", name: "Lola Nena's Kitchen", tagline: "Sunday lunch, every day",
    description: "Laing, Bicol express and crispy pata from Lola Nena's own recipe book, served family-style in an old Vinzons house. Save room for angko.",
    category: "food", city: "vinzons", neighborhood: "vinzons-town", address: "Santa Cruz St, Vinzons, Camarines Norte", lat: 14.173602, lng: 122.90829,
    phone: "+63 54 555 0120", priceLevel: 2, tags: ["family style", "comfort food", "heritage recipes"], cuisine: ["Bicolano", "Filipino"], palette: P.food, prop: "bowls", hours: h(10, 21), kin: "askal", publishedDaysAgo: 250,
    menu: [{ name: "Bicol Express", price: 16000, section: "Mains", signature: true }, { name: "Laing", price: 12000, section: "Mains" }, { name: "Angko", description: "Sticky rice balls with sweet peanut filling", price: 5000, section: "Dessert" }],
  },
  {
    slug: "layag-calaguas-tours", name: "Layag Calaguas Tours", tagline: "White sand is only a boat ride away",
    description: "Small-group day trips and overnight camps on the Calaguas Islands, leaving early from Vinzons Port. Life vests, lunch and a crew who grew up on this water.",
    category: "nature", city: "vinzons", neighborhood: "vinzons-town", address: "Vinzons Port, Vinzons, Camarines Norte", lat: 14.182022, lng: 122.907875,
    phone: "+63 917 555 0155", priceLevel: 3, tags: ["island hopping", "camping", "beach", "boat", "things to do"], palette: P.teal, prop: "plants", hours: h(5, 17), publishedDaysAgo: 8,
  },
  {
    slug: "kanto-kape", name: "Kanto Kape", tagline: "Your corner coffee, Labo style",
    description: "A tiny standing-bar espresso spot by the highway in Labo. Locally roasted, fast, friendly, and the barista remembers your name by the third visit.",
    category: "coffee", city: "labo", neighborhood: "labo-town", address: "Maharlika Highway, Labo, Camarines Norte", lat: 14.154816, lng: 122.829452,
    phone: "+63 917 555 0193", instagram: "@kantokape.labo", priceLevel: 1, tags: ["espresso bar", "grab and go", "local roast"], palette: P.cafeDusk, prop: "cups", hours: h(6, 19), publishedDaysAgo: 12,
  },
  {
    slug: "ugat-ceramics", name: "Ugat Ceramics Studio", tagline: "Make something with your hands",
    description: "Wheel-throwing and hand-building workshops in a quiet Labo courtyard. Take a two-hour class, come back in two weeks to collect your fired piece.",
    category: "arts", city: "labo", neighborhood: "labo-town", address: "Labo town proper, Labo, Camarines Norte", lat: 14.153825, lng: 122.826593,
    phone: "+63 917 555 0133", priceLevel: 2, tags: ["workshop", "pottery", "date idea", "things to do"], palette: P.clay, prop: "pottery", hours: h(10, 19, [2, 3, 4, 5, 6, 0]), publishedDaysAgo: 30,
  },
  {
    slug: "habi-coffee", name: "Habi Coffee", tagline: "Woven from slow Paracale mornings",
    description: "Handwoven abaca on the walls, barako in the grinder, and big tables for long study sessions. The student favourite in Paracale.",
    category: "coffee", city: "paracale", neighborhood: "paracale-town", address: "Paracale town proper, Paracale, Camarines Norte", lat: 14.279215, lng: 122.786643,
    phone: "+63 917 555 0179", priceLevel: 1, tags: ["study spot", "budget", "wifi"], palette: P.heritage, prop: "cups", hours: h(8, 22), publishedDaysAgo: 220,
  },
  {
    slug: "ginintuan-goldsmiths", name: "Ginintuan Goldsmiths", tagline: "Handmade gold, the Paracale way",
    description: "Watch local goldsmiths shape rings and earrings by hand in a town known for its gold. Repairs while you wait, and a small shelf of pieces to take home.",
    category: "shopping", city: "paracale", neighborhood: "paracale-town", address: "Candelaria St, Paracale, Camarines Norte", lat: 14.280292, lng: 122.788586,
    phone: "+63 54 555 0171", priceLevel: 3, tags: ["jewellery", "handmade", "gold", "gifts"], palette: P.market, prop: "pottery", hours: h(9, 18, [1, 2, 3, 4, 5, 6]), publishedDaysAgo: 26,
  },
];

export interface DemoKin {
  key: string;
  name: string;
  title: string;
  rarity: "COMMON" | "UNCOMMON" | "RARE" | "EPIC" | "LEGENDARY" | "LIMITED";
  category: string;
  business?: string;
  personality: string;
  lore: string;
  ability: KinAbility;
  maxLevel: number;
  art: string;
  templateKey?: string;
  stages: { name: string; minLevel: number; description: string }[];
  availableFrom?: string;
  availableTo?: string;
  /** One of the snacks in src/lib/game/care.ts. */
  snack?: Snack;
}

export const KINS: DemoKin[] = [
  {
    key: "bigbrew", name: "Bigbrew", title: "The Coffee Kin", rarity: "COMMON", category: "coffee", business: "moonlight-cafe", art: "bigbrew", templateKey: "brew", maxLevel: 10, snack: "pandesal",
    personality: "A chill coffee companion who always knows the best spots in town.",
    lore: "Legend says Bigbrew was born from the last cup poured at Moonlight Café on a rainy night in Daet. He wears his shades indoors, curls his mustache before every shift, and has never once spilled a drop.",
    ability: { type: "category_xp_bonus", name: "Brew Boost", description: "Earn 20% extra XP at coffee shops (up to +30 per visit).", categories: ["coffee"], percent: 20, maxPerCheckin: 30 },
    stages: [
      { name: "Beanie Brew", minLevel: 1, description: "A fresh little cup with big dreams and a tiny bean on top." },
      { name: "Café Supremo", minLevel: 5, description: "Shades on, mustache curled, scarf flowing — confidence, brewed." },
      { name: "Barista King", minLevel: 10, description: "Crowned ruler of the perfect pour. Bow to the foam." },
    ],
  },
  {
    key: "askal", name: "Askal", title: "The Street-Smart Pup", rarity: "COMMON", category: "food", business: "lola-nenas-kitchen", art: "askal", templateKey: "askal", maxLevel: 10, snack: "angko",
    personality: "Loyal, scrappy and nose-first into every new street.",
    lore: "Askal grew up behind Lola Nena's kitchen door, raised on laing scraps and kindness. He knows every eskinita in Vinzons by smell.",
    ability: { type: "category_xp_bonus", name: "Foodie", description: "Earn 20% extra XP at restaurants and food spots (up to +30 per visit).", categories: ["food"], percent: 20, maxPerCheckin: 30 },
    stages: [
      { name: "Tuta", minLevel: 1, description: "A tiny pup with a big appetite." },
      { name: "Askal", minLevel: 5, description: "Ears up, tail wagging, nose on the trail." },
      { name: "Bantay", minLevel: 10, description: "Guardian of the barangay, friend to every tindahan." },
    ],
  },
  {
    key: "maya", name: "Maya", title: "The Songbird of the Town", rarity: "COMMON", category: "arts", business: "lakbay-bookshop", art: "maya", templateKey: "maya", maxLevel: 10, snack: "pili",
    personality: "Cheerful, curious and always first to spot something new.",
    lore: "Maya nests in the top shelf of Lakbay Bookshop, between a poetry anthology and a well-loved atlas. She hums whatever the last reader was thinking.",
    ability: { type: "collector_bonus", name: "Collector", description: "Earn +40 XP whenever you collect a new Kin.", flatXp: 40 },
    stages: [
      { name: "Sisiw", minLevel: 1, description: "A fluffy chick learning its first song." },
      { name: "Maya", minLevel: 5, description: "Hops from rooftop to rooftop, never lost." },
      { name: "Maya Diwa", minLevel: 10, description: "Its song guides lost explorers home." },
    ],
  },
  {
    key: "butiki", name: "Butiki", title: "The Night-Owl Gecko", rarity: "UNCOMMON", category: "nightlife", business: "night-owl-bagasbas", art: "butiki", templateKey: "butiki", maxLevel: 10, snack: "pili",
    personality: "Quick, clever and wide awake when the beach lights come on.",
    lore: "Butiki clicks twice when the DJ drops a good record. Regulars at Night Owl say if he clicks three times, the next round is on the house. (It isn't.)",
    ability: { type: "category_xp_bonus", name: "Night Owl", description: "Earn 20% extra XP at nightlife and entertainment spots.", categories: ["nightlife", "entertainment", "gaming"], percent: 20, maxPerCheckin: 30 },
    stages: [
      { name: "Tiki", minLevel: 1, description: "Small enough to hide behind a menu." },
      { name: "Butiki", minLevel: 5, description: "Glows faintly under the neon." },
      { name: "Tuko Lord", minLevel: 10, description: "Its call carries all the way down the boulevard." },
    ],
  },
  {
    key: "pawikan", name: "Pawikan", title: "The Long-Journey Turtle", rarity: "RARE", category: "fitness", business: "alon-surf-club", art: "pawikan", templateKey: "pawikan", maxLevel: 10, snack: "buko",
    personality: "Patient, calm and in it for the long run.",
    lore: "Pawikan rode the current all the way to Bagasbas to join the sunrise surf class. Slow and steady, she has never missed a morning.",
    ability: { type: "return_bonus", name: "Homecoming", description: "Earn 20% extra XP when you return to places you've visited before.", percent: 20, maxPerCheckin: 25 },
    stages: [
      { name: "Hatchling", minLevel: 1, description: "Just made it to the shore." },
      { name: "Pawikan", minLevel: 5, description: "Rides the warm currents with ease." },
      { name: "Elder Pawikan", minLevel: 10, description: "Has seen every island twice." },
    ],
  },
  {
    key: "butanding", name: "Butanding", title: "The Gentle Giant", rarity: "EPIC", category: "food", business: "mercedes-saturday-market", art: "butanding", maxLevel: 10, snack: "buko",
    personality: "Enormous, gentle and happiest in a crowd.",
    lore: "Butanding came up the coast from Donsol and drifts through the Saturday market like it's warm water, the spots on her back glittering like string lights. Vendors swear sales go up when she's around.",
    ability: { type: "discovery_bonus", name: "Wanderer", description: "Earn 25% extra XP when you discover a brand-new place.", percent: 25, maxPerCheckin: 40 },
    stages: [
      { name: "Pating Liit", minLevel: 1, description: "A spotted little shark the size of a pandesal." },
      { name: "Butanding", minLevel: 5, description: "Glides gently between the stalls." },
      { name: "Donsol Dream", minLevel: 10, description: "Her spots shine like a sky full of stars." },
    ],
  },
  {
    key: "sarimanok", name: "Sarimanok", title: "The Legendary Bird", rarity: "LEGENDARY", category: "travel", business: "bantayog-heritage-walks", art: "sarimanok", maxLevel: 20, snack: "pinya",
    personality: "Proud, radiant and a keeper of old stories.",
    lore: "Said to have flown in from Lanao carrying a fish in its beak and a thousand stories in its feathers, the Sarimanok perches above the oldest Rizal Monument in the country and only shows itself to patient explorers.",
    ability: { type: "discovery_bonus", name: "Storykeeper", description: "Earn 25% extra XP when you discover a new place.", percent: 25, maxPerCheckin: 40 },
    stages: [
      { name: "Sisiw ng Lanao", minLevel: 1, description: "A chick with one bright feather." },
      { name: "Manok Diwa", minLevel: 5, description: "Its tail begins to swirl with colour." },
      { name: "Sarimanok", minLevel: 10, description: "Plumage of every colour, a fish in its beak." },
      { name: "Sarimanok Ginto", minLevel: 20, description: "Golden, glowing, the stuff of legend." },
    ],
  },
  {
    key: "pilandok", name: "Pilandok", title: "The Clever Mouse-Deer", rarity: "RARE", category: "coffee", art: "pilandok", maxLevel: 10, snack: "pinya",
    personality: "A trickster with a heart of gold and a nose for hidden cafés.",
    lore: "Nobody adopts Pilandok. Pilandok adopts you, but only after you've proven you know your cafés. Hatches from the Café Hunter quest.",
    ability: { type: "category_xp_bonus", name: "Café Scout", description: "Earn 15% extra XP at coffee shops.", categories: ["coffee"], percent: 15, maxPerCheckin: 20 },
    stages: [
      { name: "Usa Liit", minLevel: 1, description: "Tiny hooves, enormous ears." },
      { name: "Pilandok", minLevel: 5, description: "Quick as a rumour." },
      { name: "Pilandok Pantas", minLevel: 10, description: "Wise, sly and always one step ahead." },
    ],
  },
  {
    key: "parol-maya", name: "Parol Maya", title: "Limited · Christmas 2026", rarity: "LIMITED", category: "lifestyle", art: "maya", maxLevel: 10, snack: "angko",
    availableFrom: "2026-12-01T00:00:00+08:00", availableTo: "2027-01-06T23:59:59+08:00",
    personality: "A festive songbird who glows like a parol.",
    lore: "Appears only during the Filipino Christmas season, from the first parol lit in December until Three Kings. Earn her at the Parol Night Market.",
    ability: { type: "group_bonus", name: "Simbang Gabi", description: "Earn 15% more when you and a friend go together.", percent: 15, requiresFeature: "group_checkins" },
    stages: [
      { name: "Parol Sisiw", minLevel: 1, description: "A star-shaped chick wrapped in capiz." },
      { name: "Parol Maya", minLevel: 5, description: "Glows warm gold at dusk." },
      { name: "Noche Buena", minLevel: 10, description: "A whole star lantern in flight." },
    ],
  },
  {
    key: "simoy", name: "Simoy", title: "The Amihan Kin", rarity: "LIMITED", category: "nature", art: "simoy", maxLevel: 10, snack: "pinya",
    personality: "Light-hearted, curious and impossible to keep indoors.",
    lore: "When the amihan arrives, someone at Bagasbas always lets go of a kite. This one never came down. It follows whoever is out exploring.",
    ability: { type: "discovery_bonus", name: "Tailwind", description: "Earn 15% extra XP at places you've never been.", percent: 15, maxPerCheckin: 25 },
    stages: [
      { name: "Munting Saranggola", minLevel: 1, description: "A small paper kite that wriggles when it laughs." },
      { name: "Habol-Hangin", minLevel: 5, description: "Two tails now, and always a little ahead of you." },
      { name: "Hari ng Amihan", minLevel: 10, description: "Wide wings, a woven banig pattern and the whole sky to itself." },
    ],
  },
];

export interface DemoReward {
  key: string;
  business: string;
  title: string;
  description: string;
  terms: string;
  requirement: RewardRequirement;
  kin?: string;
  resetsKin?: boolean;
  inventory: number | null;
  validityDays: number | null;
  /** What one costs the owner to make, in centavos. */
  costCents?: number;
}

export const REWARDS: DemoReward[] = [
  { key: "moonlight-signature", business: "moonlight-cafe", kin: "bigbrew", resetsKin: true, costCents: 5500, title: "Free Moonlight Signature", description: "Max out Bigbrew and your next Moonlight Signature is on us.", terms: "One drink per Kin journey. Dine-in or take-out. Not combinable with other promos.", requirement: { type: "kin_level", level: 10 }, inventory: 100, validityDays: 30 },
  { key: "moonlight-pastry", business: "moonlight-cafe", costCents: 700, title: "10% off pastries", description: "Thanks for coming back! Enjoy 10% off any pastry.", terms: "Single use. Pastries only.", requirement: { type: "visits", count: 3 }, inventory: null, validityDays: 30 },
  { key: "lola-angko", business: "lola-nenas-kitchen", kin: "askal", resetsKin: true, title: "Free angko with any meal", description: "Raise Askal to level 10 for a plate of Lola's famous angko.", terms: "With any main course. One per Kin journey.", requirement: { type: "kin_level", level: 10 }, inventory: 200, validityDays: 30 },
  { key: "nightowl-fries", business: "night-owl-bagasbas", kin: "butiki", title: "Bottomless kamote fries", description: "Reach Butiki level 5 for a bottomless basket on your next visit.", terms: "For the table, one evening. 21+ venue.", requirement: { type: "kin_level", level: 5 }, inventory: 150, validityDays: 21 },
  { key: "alon-lesson", business: "alon-surf-club", title: "Free surf lesson for a friend", description: "Bring a friend and their first lesson is on us.", terms: "Booking required. Depends on the waves.", requirement: { type: "visits", count: 2 }, inventory: 80, validityDays: 45 },
  { key: "mercedes-voucher", business: "mercedes-saturday-market", kin: "butanding", resetsKin: true, title: "₱100 market voucher", description: "Max out Butanding and spend ₱100 at any participating stall.", terms: "Valid at stalls displaying the LIBO sticker. No change given.", requirement: { type: "kin_level", level: 10 }, inventory: 120, validityDays: 30 },
  { key: "kanto-upgrade", business: "kanto-kape", title: "Free size upgrade", description: "Third visit? Your next drink is upsized, on the house.", terms: "Any espresso drink.", requirement: { type: "visits", count: 3 }, inventory: null, validityDays: 30 },
  { key: "bantayog-night", business: "bantayog-heritage-walks", kin: "sarimanok", resetsKin: true, title: "Free Lantern Night Walk", description: "Raise the legendary Sarimanok to level 20 for a free night tour.", terms: "Reservation required. Friday & Saturday nights.", requirement: { type: "kin_level", level: 20 }, inventory: 30, validityDays: 60 },
];

export interface DemoQuest {
  slug: string;
  title: string;
  description: string;
  type: "DAILY" | "WEEKLY" | "MONTHLY" | "SPECIAL" | "EVENT" | "BUSINESS" | "CITY";
  requirements: QuestRequirement[];
  reward: QuestReward & { rewardKey?: string; kinKey?: string };
  business?: string;
  city?: string;
  sortOrder: number;
  endsInDays?: number;
  startsInDays?: number;
  /** Slug of the season it belongs to. */
  season?: string;
}

export const QUESTS: DemoQuest[] = [
  { slug: "daily-explorer", title: "Daily Explorer", description: "Check in anywhere today.", type: "DAILY", requirements: [{ type: "complete_checkins", count: 1 }], reward: { xp: 50 }, sortOrder: 1 },
  { slug: "weekend-wanderer", title: "Weekend Wanderer", description: "Discover 3 places you've never been to this week.", type: "WEEKLY", requirements: [{ type: "visit_new", count: 3 }], reward: { xp: 500 }, sortOrder: 2 },
  { slug: "weekly-regular", title: "Creature of Habit", description: "Check in 5 times this week.", type: "WEEKLY", requirements: [{ type: "complete_checkins", count: 5 }], reward: { xp: 300 }, sortOrder: 3 },
  { slug: "monthly-1000", title: "Thousand-Step Month", description: "Earn 1,000 XP this month.", type: "MONTHLY", requirements: [{ type: "earn_xp", amount: 1000 }], reward: { xp: 400 }, sortOrder: 4 },
  { slug: "cafe-hunter", title: "Café Hunter", description: "Visit 5 different cafés to hatch a Rare Kin Egg.", type: "SPECIAL", requirements: [{ type: "visit_category", category: "coffee", count: 5, distinct: true }], reward: { xp: 250, kinKey: "pilandok", label: "Rare Kin Egg" }, sortOrder: 5 },
  { slug: "hidden-gems", title: "Hidden Gems", description: "Discover 3 places few explorers have found.", type: "SPECIAL", requirements: [{ type: "visit_hidden_gem", count: 3 }], reward: { xp: 1000 }, sortOrder: 6 },
  { slug: "daet-explorer", title: "Discover Daet", description: "Visit 4 different places in Daet.", type: "CITY", city: "daet", requirements: [{ type: "visit_city", city: "daet", count: 4 }], reward: { xp: 600 }, sortOrder: 7 },
  { slug: "moonlight-regular", title: "Moonlight Regular", description: "Visit Moonlight Café 3 times.", type: "BUSINESS", business: "moonlight-cafe", requirements: [{ type: "visit_business", businessId: "moonlight-cafe", count: 3, label: "Visit Moonlight Café 3 times" }], reward: { xp: 250 }, sortOrder: 8 },
  { slug: "lola-sunday", title: "Lola's Favourite Apo", description: "Have lunch at Lola Nena's 3 times before the month ends.", type: "BUSINESS", business: "lola-nenas-kitchen", requirements: [{ type: "visit_business", businessId: "lola-nenas-kitchen", count: 3 }], reward: { xp: 300 }, sortOrder: 9, endsInDays: 33 },
  // The season's own quests. They run for as long as it does.
  { slug: "amihan-first-breeze", title: "First Breeze", description: "Visit 3 different places while the amihan blows.", type: "SPECIAL", season: "amihan-2027", requirements: [{ type: "visit_in_season", count: 3 }], reward: { xp: 150 }, sortOrder: 20 },
  { slug: "amihan-kape-weather", title: "Kape Weather", description: "Warm up at 3 different cafés.", type: "SPECIAL", season: "amihan-2027", requirements: [{ type: "visit_category", category: "coffee", count: 3, distinct: true, label: "Visit 3 different cafés" }], reward: { xp: 250 }, sortOrder: 21 },
  { slug: "amihan-follow-the-wind", title: "Follow the Wind", description: "Visit 10 different places. Simoy joins you at the end.", type: "SPECIAL", season: "amihan-2027", requirements: [{ type: "visit_in_season", count: 10 }], reward: { xp: 500, kinKey: "simoy", label: "Simoy" }, sortOrder: 22 },
  { slug: "parol-night", title: "Parol Night", description: "Attend the Parol Night Market to meet the limited Parol Maya.", type: "EVENT", requirements: [{ type: "attend_event", count: 1 }], reward: { xp: 300, kinKey: "parol-maya", label: "Limited Kin" }, sortOrder: 10, startsInDays: 3, endsInDays: 40 },
];

export const BADGES: { slug: string; name: string; description: string; icon: string; tier: number; criteria: BadgeCriteria; xpReward: number }[] = [
  { slug: "first-discovery", name: "First Discovery", description: "Discover your first place.", icon: "compass", tier: 1, criteria: { type: "distinct_businesses", count: 1 }, xpReward: 25 },
  { slug: "first-checkin", name: "First Check-In", description: "Complete your first verified check-in.", icon: "pin", tier: 1, criteria: { type: "checkins", count: 1 }, xpReward: 0 },
  { slug: "cafe-explorer", name: "Café Explorer", description: "Visit 3 different cafés.", icon: "coffee", tier: 1, criteria: { type: "category_visits", category: "coffee", count: 3 }, xpReward: 50 },
  { slug: "food-hunter", name: "Food Hunter", description: "Eat your way through 3 different food spots.", icon: "utensils", tier: 1, criteria: { type: "category_visits", category: "food", count: 3 }, xpReward: 50 },
  { slug: "city-explorer", name: "City Explorer", description: "Explore 5 different parts of the province.", icon: "map", tier: 2, criteria: { type: "neighborhoods", count: 5 }, xpReward: 100 },
  { slug: "weekend-wanderer", name: "Weekend Wanderer", description: "Check in on 4 weekend days.", icon: "sun", tier: 1, criteria: { type: "weekend_visits", count: 4 }, xpReward: 50 },
  { slug: "rare-collector", name: "Rare Collector", description: "Collect a Rare Kin or better.", icon: "gem", tier: 2, criteria: { type: "kins_collected", count: 1, minRarity: "RARE" }, xpReward: 100 },
  { slug: "kin-master", name: "Kin Master", description: "Complete a full Kin journey.", icon: "crown", tier: 3, criteria: { type: "kin_cycles", count: 1 }, xpReward: 150 },
  { slug: "reward-hunter", name: "Reward Hunter", description: "Redeem 3 rewards.", icon: "gift", tier: 2, criteria: { type: "rewards_redeemed", count: 3 }, xpReward: 100 },
  { slug: "hidden-gem-finder", name: "Hidden Gem Finder", description: "Discover 3 hidden gems.", icon: "sparkles", tier: 2, criteria: { type: "hidden_gems", count: 3 }, xpReward: 100 },
  { slug: "explorer-100", name: "Explorer 100", description: "Discover 100 places.", icon: "trophy", tier: 4, criteria: { type: "distinct_businesses", count: 100 }, xpReward: 500 },
];

export interface DemoEvent {
  business: string;
  name: string;
  description: string;
  /** days from seed date (local), hour start, duration hours */
  inDays: number;
  /** 0 = Sunday … 6 = Saturday: the first such day on or after `inDays`. */
  weekday?: number;
  hour: number;
  hours: number;
  capacity: number | null;
  rewardKey?: string;
  questSlug?: string;
}

export const EVENTS: DemoEvent[] = [
  { business: "moonlight-cafe", name: "Acoustic Night at Moonlight", description: "Local singer-songwriters, candlelight and Bigbrew's favourite blend. Check in during the show and stay for the encore.", inDays: 0, hour: 19, hours: 4, capacity: 40 },
  { business: "mercedes-saturday-market", name: "Mercedes Saturday Market", description: "The weekly food crawl by the fish port. The morning's catch, kakanin, fresh fruit and new stalls every week.", weekday: 6, inDays: 0, hour: 5, hours: 8, capacity: null },
  { business: "bantayog-heritage-walks", name: "Lantern Night Walk", description: "A storyteller-led walk through old Daet by lantern light, starting at the First Rizal Monument. Ends with tsokolate.", inDays: 6, hour: 18, hours: 2, capacity: 20 },
  { business: "mercedes-saturday-market", name: "Parol Night Market", description: "A special evening edition of the market with parol makers, carolers and the limited Parol Maya Kin.", inDays: 5, hour: 17, hours: 5, capacity: 500, questSlug: "parol-night" },
  { business: "arcade-tambayan", name: "Tambayan Fight Night", description: "Weekly fighting-game tournament. Bring your stick. Spectators welcome.", inDays: 2, hour: 19, hours: 4, capacity: 64 },
];

/** Demo explorers. Jade's journey is designed to sit one visit away from maxing Bigbrew. */
export const EXPLORERS = [
  { email: "jade@demo.libo.app", username: "jade", displayName: "Jade", city: "daet", interests: ["coffee", "food", "arts", "travel"], bio: "Chasing the perfect pour-over across Camarines Norte" },
  { email: "migs@demo.libo.app", username: "migs", displayName: "Migs", city: "daet", interests: ["nightlife", "food"], bio: "Bagasbas after dark." },
  { email: "bea@demo.libo.app", username: "bea.explores", displayName: "Bea", city: "daet", interests: ["arts", "coffee"], bio: "Bookshops and bad puns." },
  { email: "paolo@demo.libo.app", username: "paolo", displayName: "Paolo", city: "daet", interests: ["fitness", "coffee"], bio: null },
  { email: "ria@demo.libo.app", username: "ria", displayName: "Ria", city: "vinzons", interests: ["food", "family"], bio: "Vinzons local." },
  { email: "enzo@demo.libo.app", username: "enzo", displayName: "Enzo", city: "labo", interests: ["gaming", "entertainment"], bio: null },
  { email: "kat@demo.libo.app", username: "kat", displayName: "Kat", city: "daet", interests: ["travel", "arts"], bio: "Heritage nerd." },
  { email: "luis@demo.libo.app", username: "luis", displayName: "Luis", city: "mercedes", interests: ["food", "shopping"], bio: null },
];

/**
 * Moonlight Café's crowd, so its weekly report has a story to tell: a few people who practically
 * live there, some weekly regulars, and new faces every week. `since` = weeks ago they first came,
 * `days` = the weekdays they tend to come (0 = Sunday), `skip` = every how many visits they miss one.
 */
export const MOONLIGHT_CROWD: { name: string; since: number; days: number[]; skip?: number; last?: number }[] = [
  { name: "Ana", since: 8, days: [5, 1], skip: 7 },
  { name: "Ben", since: 7, days: [6, 3], skip: 5 },
  { name: "Carla", since: 6, days: [5, 0] },
  { name: "Dino", since: 6, days: [4, 6], skip: 6 },
  { name: "Ella", since: 7, days: [6] },
  { name: "Franco", since: 6, days: [5], skip: 4 },
  { name: "Gia", since: 5, days: [0] },
  { name: "Hans", since: 5, days: [6], skip: 4 },
  { name: "Iya", since: 4, days: [5, 3], skip: 3 },
  { name: "Jun", since: 4, days: [1] },
  { name: "Kim", since: 4, days: [6] },
  { name: "Leo", since: 3, days: [5, 6] },
  { name: "Mara", since: 3, days: [0, 4] },
  { name: "Nico", since: 2, days: [6, 1] },
  { name: "Olive", since: 2, days: [5] },
  { name: "Pia", since: 2, days: [4, 0] },
  { name: "Ramil", since: 1, days: [5, 6] },
  { name: "Tess", since: 1, days: [6] },
  { name: "Una", since: 1, days: [3, 5] },
  { name: "Vic", since: 1, days: [0] },
  { name: "Wena", since: 0, days: [1] },
  { name: "Yoyo", since: 0, days: [1, 5] },
  { name: "Lito", since: 6, days: [6], last: 4 },
  { name: "Sol", since: 5, days: [5], last: 3 },
];

/** Seasons: a few weeks with their own look, quests and Kin. The amihan is kite season and the best surf at Bagasbas. */
export const SEASONS = [
  {
    slug: "amihan-2027", name: "Amihan", tagline: "The cool wind is here. So is Simoy.", theme: "amihan", kin: "simoy",
    story: "From December to February the amihan cools the mornings, fills the sky with kites and brings good waves to Bagasbas. It's the best time of the year to go out, and to warm up again with a hot cup of kape.",
    startsAt: "2026-12-01T00:00:00+08:00", endsAt: "2027-02-28T23:59:59+08:00",
  },
];

/** Who knows whom. The last one is still waiting for Jade's answer. */
export const JADES_FRIENDS = ["bea@demo.libo.app", "kat@demo.libo.app", "migs@demo.libo.app"];
export const JADES_REQUEST = "ria@demo.libo.app";
/** Regulars who come to Moonlight with a friend: the second one arrives a few minutes after the first. */
export const MOONLIGHT_PAIRS: Record<string, string> = { Leo: "Ana", Olive: "Carla", Ramil: "Leo", Kim: "Ben", Nico: "Dino", Tess: "Kim", Pia: "Mara" };

export const REVIEWS: { business: string; by: string; rating: number; body: string }[] = [
  { business: "moonlight-cafe", by: "bea@demo.libo.app", rating: 5, body: "The Moonlight Signature is dangerous. Stayed till closing writing my thesis and nobody rushed me." },
  { business: "moonlight-cafe", by: "kat@demo.libo.app", rating: 5, body: "Best late-night coffee in Daet. Bigbrew evolved on my fifth visit and I may have squealed." },
  { business: "moonlight-cafe", by: "migs@demo.libo.app", rating: 4, body: "Great beans, cozy vibe. Gets packed after 9 on weekends." },
  { business: "lola-nenas-kitchen", by: "ria@demo.libo.app", rating: 5, body: "Tastes exactly like Sunday at my lola's. The laing is the real deal." },
  { business: "pantalan-grill", by: "luis@demo.libo.app", rating: 5, body: "Tuna belly straight off the boat. Go before noon and grab a table by the water." },
  { business: "night-owl-bagasbas", by: "migs@demo.libo.app", rating: 5, body: "Calamansi sour, vinyl and the sound of waves. Perfect Friday." },
  { business: "mercedes-saturday-market", by: "luis@demo.libo.app", rating: 4, body: "Come early and hungry. The grilled squid stall at the corner is the move." },
  { business: "bantayog-heritage-walks", by: "kat@demo.libo.app", rating: 5, body: "I walk past that monument every day and never knew the story. The lantern walk is magical." },
  { business: "alon-surf-club", by: "paolo@demo.libo.app", rating: 5, body: "Stood up on my third try! Sunrise on the boulevard is unreal." },
  { business: "arcade-tambayan", by: "enzo@demo.libo.app", rating: 5, body: "Restored cabinets in perfect condition. Fight night crowd is hype." },
  { business: "habi-coffee", by: "bea@demo.libo.app", rating: 4, body: "Big tables, cheap barako, fast wifi. Student heaven." },
  { business: "lakbay-bookshop", by: "bea@demo.libo.app", rating: 5, body: "Found a first-edition Nick Joaquin for ₱300. Maya agrees this is home." },
  { business: "ugat-ceramics", by: "ria@demo.libo.app", rating: 5, body: "My bowl came out lopsided and I love it. Teachers are so patient." },
];
