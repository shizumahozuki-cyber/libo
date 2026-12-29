/**
 * DEMO CONTENT — fictional businesses in real Metro Manila neighbourhoods.
 * Every row created from this file is marked isDemo = true. Never ship to production.
 */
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
    slug: "manila", name: "Manila", lat: 14.5896, lng: 120.9811, passportGoal: 100,
    neighborhoods: [
      { slug: "malate", name: "Malate", lat: 14.5714, lng: 120.9874 },
      { slug: "ermita", name: "Ermita", lat: 14.5826, lng: 120.9847 },
      { slug: "binondo", name: "Binondo", lat: 14.6006, lng: 120.9746 },
      { slug: "intramuros", name: "Intramuros", lat: 14.5906, lng: 120.975 },
    ],
  },
  {
    slug: "makati", name: "Makati", lat: 14.5547, lng: 121.0244, passportGoal: 50,
    neighborhoods: [
      { slug: "poblacion", name: "Poblacion", lat: 14.5655, lng: 121.031 },
      { slug: "salcedo", name: "Salcedo Village", lat: 14.5603, lng: 121.0237 },
      { slug: "legazpi", name: "Legazpi Village", lat: 14.5552, lng: 121.0174 },
    ],
  },
  {
    slug: "bgc", name: "BGC", lat: 14.5509, lng: 121.0509, passportGoal: 40,
    neighborhoods: [
      { slug: "high-street", name: "High Street", lat: 14.5509, lng: 121.0509 },
      { slug: "uptown", name: "Uptown", lat: 14.5565, lng: 121.0545 },
    ],
  },
  {
    slug: "quezon-city", name: "Quezon City", lat: 14.6488, lng: 121.0509, passportGoal: 50,
    neighborhoods: [
      { slug: "maginhawa", name: "Maginhawa", lat: 14.645, lng: 121.06 },
      { slug: "cubao", name: "Cubao", lat: 14.6197, lng: 121.0532 },
    ],
  },
  {
    slug: "pasig", name: "Pasig", lat: 14.5764, lng: 121.0851, passportGoal: 30,
    neighborhoods: [{ slug: "kapitolyo", name: "Kapitolyo", lat: 14.572, lng: 121.06 }],
  },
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
    description: "A warm little café tucked off Remedios Circle, pulling single-origin Benguet and Sagada beans until midnight. Moonlight is where Malate's night owls, students and musicians cross paths over a cup of something good. Home of Bigbrew.",
    category: "coffee", city: "manila", neighborhood: "malate", address: "1820 Maria Orosa St, Malate, Manila", lat: 14.57093, lng: 120.98672,
    phone: "+63 2 8521 0428", website: "https://moonlightcafe.example.ph", instagram: "@moonlightcafe.mnl", priceLevel: 2,
    tags: ["specialty coffee", "late night", "wifi", "pastries", "study spot"], palette: P.cafe, prop: "cups", hours: h(8, 24), kin: "bigbrew", publishedDaysAgo: 120, owner: "moonlight",
    menu: [
      { name: "Moonlight Signature", description: "Muscovado, sea salt cream, double shot of Benguet espresso", price: 19500, section: "Signature", signature: true },
      { name: "Sagada Pour-Over", description: "Bright, floral, brewed to order", price: 18000, section: "Coffee" },
      { name: "Spanish Latte", price: 16500, section: "Coffee" },
      { name: "Kapeng Barako Americano", price: 12000, section: "Coffee" },
      { name: "Ube Cheese Pandesal", description: "Baked every afternoon", price: 8500, section: "Pastries" },
      { name: "Calamansi Bar", price: 9500, section: "Pastries" },
    ],
  },
  {
    slug: "halo-halo-republic", name: "Halo-Halo Republic", tagline: "Fourteen layers of happiness",
    description: "Shaved ice, leche flan, ube halaya, pinipig and a dozen secret toppings — Ermita's sweetest stop since the 90s, now with a modern dessert bar.",
    category: "food", city: "manila", neighborhood: "ermita", address: "512 A. Mabini St, Ermita, Manila", lat: 14.58262, lng: 120.98471,
    phone: "+63 2 8523 1188", priceLevel: 1, tags: ["dessert", "halo-halo", "family friendly"], cuisine: ["Filipino", "Dessert"], palette: P.dessert, prop: "dessert", hours: h(10, 22), publishedDaysAgo: 75,
    menu: [{ name: "Republic Special Halo-Halo", price: 18500, section: "Halo-Halo", signature: true }, { name: "Mais con Yelo", price: 9500, section: "Classics" }],
  },
  {
    slug: "binondo-dumpling-house", name: "Binondo Dumpling House", tagline: "Hand-folded since three generations ago",
    description: "Steam rises from bamboo baskets all day on Ongpin. Pork-and-chive dumplings, xiao long bao and the best kikiam in Chinatown, folded by hand in the open kitchen.",
    category: "food", city: "manila", neighborhood: "binondo", address: "723 Ongpin St, Binondo, Manila", lat: 14.60061, lng: 120.97462,
    phone: "+63 2 8242 6610", priceLevel: 2, tags: ["dumplings", "chinatown", "noodles"], cuisine: ["Chinese", "Filipino-Chinese"], palette: P.red, prop: "bowls", hours: h(9, 21), publishedDaysAgo: 200,
    menu: [{ name: "Pork & Chive Dumplings (12)", price: 22000, section: "Dumplings", signature: true }, { name: "Xiao Long Bao (6)", price: 24000, section: "Dumplings" }, { name: "Beef Wonton Noodle Soup", price: 26000, section: "Noodles" }],
  },
  {
    slug: "intramuros-heritage-walks", name: "Intramuros Heritage Walks", tagline: "Stories behind the stone walls",
    description: "Guided walking tours through the Walled City — from Fort Santiago at dawn to lantern-lit night walks along the baluartes. Small groups, local storytellers.",
    category: "travel", city: "manila", neighborhood: "intramuros", address: "Plaza San Luis Complex, General Luna St, Intramuros, Manila", lat: 14.58916, lng: 120.97512,
    phone: "+63 917 555 0142", website: "https://heritagewalks.example.ph", priceLevel: 2, tags: ["walking tour", "history", "heritage", "photography", "things to do"], palette: P.heritage, prop: "arches", hours: h(7, 21), kin: "sarimanok", publishedDaysAgo: 160,
  },
  {
    slug: "kanto-kape", name: "Kanto Kape", tagline: "Your corner coffee, Poblacion style",
    description: "A tiny standing-bar espresso spot on a Poblacion street corner. Locally roasted, fast, friendly — and the barista remembers your name by the third visit.",
    category: "coffee", city: "makati", neighborhood: "poblacion", address: "5921 Matilde St, Poblacion, Makati", lat: 14.56491, lng: 121.03062,
    phone: "+63 917 555 0193", instagram: "@kantokape", priceLevel: 1, tags: ["espresso bar", "grab and go", "local roast"], palette: P.cafeDusk, prop: "cups", hours: h(7, 19), publishedDaysAgo: 12,
  },
  {
    slug: "night-owl-poblacion", name: "Night Owl Poblacion", tagline: "Vinyl, calamansi sours and good company",
    description: "A listening bar where the DJ only spins vinyl. Craft cocktails built on Filipino ingredients — calamansi, dalandan, tablea — and a terrace over the Poblacion lights.",
    category: "nightlife", city: "makati", neighborhood: "poblacion", address: "4/F, 5880 Ebro St, Poblacion, Makati", lat: 14.56618, lng: 121.03271,
    phone: "+63 2 8810 3321", priceLevel: 3, tags: ["cocktails", "vinyl", "rooftop", "live music"], palette: P.night, prop: "bottles", hours: [...h(18, 26, [2, 3, 4, 5, 6])], kin: "butiki", publishedDaysAgo: 95,
  },
  {
    slug: "salcedo-saturday-market", name: "Salcedo Saturday Market", tagline: "Makati's weekend food crawl",
    description: "Every Saturday morning Jaime Velasquez Park fills with lechon, kakanin, fresh produce and home cooks from all over Luzon. Come hungry, bring a tote.",
    category: "food", city: "makati", neighborhood: "salcedo", address: "Jaime Velasquez Park, Tordesillas St, Salcedo Village, Makati", lat: 14.56029, lng: 121.02369,
    phone: "+63 917 555 0110", priceLevel: 2, tags: ["market", "weekend", "street food", "family friendly", "things to do"], cuisine: ["Filipino", "Street Food"], palette: P.market, prop: "stalls", hours: h(7, 14, [6]), kin: "butanding", publishedDaysAgo: 300,
  },
  {
    slug: "greenhaus-plant-cafe", name: "Greenhaus Plant Café", tagline: "Coffee under a canopy",
    description: "A glasshouse café in Legazpi Village where every table sits under hanging monstera and pothos. Matcha, cold brew, and plant cuttings to take home.",
    category: "coffee", city: "makati", neighborhood: "legazpi", address: "120 Rada St, Legazpi Village, Makati", lat: 14.55519, lng: 121.01741,
    phone: "+63 2 8892 7712", priceLevel: 2, tags: ["plants", "matcha", "brunch", "instagrammable"], palette: P.cafeGreen, prop: "plants", hours: h(8, 20), publishedDaysAgo: 40,
  },
  {
    slug: "sikat-roastery", name: "Sikat Roastery", tagline: "Philippine beans, roasted in the open",
    description: "Watch green Mt. Apo and Kalinga beans turn golden in the roaster at the centre of the room, then taste them side-by-side in a cupping flight.",
    category: "coffee", city: "bgc", neighborhood: "high-street", address: "G/F, 9th Ave cor. 30th St, Bonifacio High Street, Taguig", lat: 14.55089, lng: 121.05094,
    phone: "+63 2 8556 2201", priceLevel: 3, tags: ["roastery", "cupping", "beans to go"], palette: P.cafe, prop: "cups", hours: h(7, 21), publishedDaysAgo: 18,
  },
  {
    slug: "bloom-fitness-bgc", name: "Bloom Fitness BGC", tagline: "Strength, mobility, community",
    description: "Small-group strength classes, sunrise run club along the Track, and a recovery lounge with cold plunge. First class is on us for LIBO explorers.",
    category: "fitness", city: "bgc", neighborhood: "high-street", address: "3/F, 7th Ave, Bonifacio Global City, Taguig", lat: 14.55301, lng: 121.04897,
    phone: "+63 2 8553 9001", priceLevel: 3, tags: ["gym", "run club", "classes", "recovery"], palette: P.teal, prop: "weights", hours: h(6, 22), kin: "pawikan", publishedDaysAgo: 140,
  },
  {
    slug: "uptown-comic-vault", name: "Uptown Comic Vault", tagline: "Komiks, manga and indie zines",
    description: "From vintage Pinoy komiks to the newest local indie zines and a wall of manga — plus board-game Fridays in the back room.",
    category: "shopping", city: "bgc", neighborhood: "uptown", address: "2/F, Uptown Parade, 38th St, Taguig", lat: 14.55651, lng: 121.05452,
    phone: "+63 2 8519 0044", priceLevel: 2, tags: ["komiks", "manga", "board games", "indie"], palette: P.comic, prop: "comics", hours: h(11, 21), publishedDaysAgo: 8,
  },
  {
    slug: "habi-coffee", name: "Habi Coffee", tagline: "Woven from Cordillera mornings",
    description: "Student favourite on Maginhawa's food street. Native weaves on the walls, Cordillera beans in the grinder, and big tables for long study sessions.",
    category: "coffee", city: "quezon-city", neighborhood: "maginhawa", address: "88 Maginhawa St, Teachers Village, Quezon City", lat: 14.64572, lng: 121.05904,
    phone: "+63 917 555 0177", priceLevel: 1, tags: ["study spot", "budget", "wifi"], palette: P.heritage, prop: "cups", hours: h(8, 23), publishedDaysAgo: 220,
  },
  {
    slug: "maginhawa-bookshop", name: "Lakbay Bookshop & Brew", tagline: "Second-hand stories, first-rate tea",
    description: "Three floors of second-hand books, local poetry chapbooks and a reading nook with tea service. Hosts open-mic poetry every first Friday.",
    category: "arts", city: "quezon-city", neighborhood: "maginhawa", address: "102 Maginhawa St, Teachers Village, Quezon City", lat: 14.64408, lng: 121.06121,
    phone: "+63 917 555 0161", priceLevel: 1, tags: ["books", "poetry", "tea", "quiet"], palette: P.book, prop: "books", hours: h(10, 21), kin: "maya", publishedDaysAgo: 180,
  },
  {
    slug: "arcade-tambayan", name: "Arcade Tambayan", tagline: "Retro cabinets, modern bragging rights",
    description: "Fifty restored arcade cabinets, rhythm games and a fighting-game corner with weekly tournaments. Tokens, halo-halo, and very loud cheering.",
    category: "gaming", city: "quezon-city", neighborhood: "cubao", address: "Cubao Expo, Gen. Romulo Ave, Cubao, Quezon City", lat: 14.61971, lng: 121.05318,
    phone: "+63 2 8911 2468", priceLevel: 1, tags: ["arcade", "retro", "tournaments", "things to do"], palette: P.arcade, prop: "arcade", hours: h(12, 24), publishedDaysAgo: 60,
  },
  {
    slug: "lola-nenas-kitchen", name: "Lola Nena's Kitchen", tagline: "Sunday lunch, every day",
    description: "Kare-kare, sinigang na hipon and crispy pata from Lola Nena's own recipe book, served family-style in a converted Kapitolyo house.",
    category: "food", city: "pasig", neighborhood: "kapitolyo", address: "17 East Capitol Dr, Kapitolyo, Pasig", lat: 14.57128, lng: 121.06049,
    phone: "+63 2 8635 7720", priceLevel: 2, tags: ["family style", "comfort food", "heritage recipes"], cuisine: ["Filipino"], palette: P.food, prop: "bowls", hours: h(11, 22), kin: "askal", publishedDaysAgo: 250,
  },
  {
    slug: "ugat-ceramics", name: "Ugat Ceramics Studio", tagline: "Make something with your hands",
    description: "Wheel-throwing and hand-building workshops with local clay from Pampanga. Take a two-hour class, come back in two weeks to collect your fired piece.",
    category: "arts", city: "pasig", neighborhood: "kapitolyo", address: "3 Brixton St, Kapitolyo, Pasig", lat: 14.57268, lng: 121.05881,
    phone: "+63 917 555 0133", priceLevel: 3, tags: ["workshop", "pottery", "date idea", "things to do"], palette: P.clay, prop: "pottery", hours: h(10, 19, [2, 3, 4, 5, 6, 0]), publishedDaysAgo: 30,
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
}

export const KINS: DemoKin[] = [
  {
    key: "bigbrew", name: "Bigbrew", title: "The Coffee Kin", rarity: "COMMON", category: "coffee", business: "moonlight-cafe", art: "bigbrew", templateKey: "brew", maxLevel: 10,
    personality: "A chill coffee companion who always knows the best spots in town.",
    lore: "Legend says Bigbrew was born from the last cup poured at Moonlight Café on a rainy night in Malate. He wears his shades indoors, curls his mustache before every shift, and has never once spilled a drop.",
    ability: { type: "category_xp_bonus", name: "Brew Boost", description: "Earn 20% extra XP at coffee shops (up to +30 per visit).", categories: ["coffee"], percent: 20, maxPerCheckin: 30 },
    stages: [
      { name: "Beanie Brew", minLevel: 1, description: "A fresh little cup with big dreams and a tiny bean on top." },
      { name: "Café Supremo", minLevel: 5, description: "Shades on, mustache curled, scarf flowing — confidence, brewed." },
      { name: "Barista King", minLevel: 10, description: "Crowned ruler of the perfect pour. Bow to the foam." },
    ],
  },
  {
    key: "askal", name: "Askal", title: "The Street-Smart Pup", rarity: "COMMON", category: "food", business: "lola-nenas-kitchen", art: "askal", templateKey: "askal", maxLevel: 10,
    personality: "Loyal, scrappy and nose-first into every new street.",
    lore: "Askal grew up behind Lola Nena's kitchen door, raised on kare-kare scraps and kindness. He knows every eskinita in Kapitolyo by smell.",
    ability: { type: "category_xp_bonus", name: "Foodie", description: "Earn 20% extra XP at restaurants and food spots (up to +30 per visit).", categories: ["food"], percent: 20, maxPerCheckin: 30 },
    stages: [
      { name: "Tuta", minLevel: 1, description: "A tiny pup with a big appetite." },
      { name: "Askal", minLevel: 5, description: "Ears up, tail wagging, nose on the trail." },
      { name: "Bantay", minLevel: 10, description: "Guardian of the barangay, friend to every tindahan." },
    ],
  },
  {
    key: "maya", name: "Maya", title: "The Songbird of the City", rarity: "COMMON", category: "arts", business: "maginhawa-bookshop", art: "maya", templateKey: "maya", maxLevel: 10,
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
    key: "butiki", name: "Butiki", title: "The Night-Owl Gecko", rarity: "UNCOMMON", category: "nightlife", business: "night-owl-poblacion", art: "butiki", templateKey: "butiki", maxLevel: 10,
    personality: "Quick, clever and wide awake when the city lights come on.",
    lore: "Butiki clicks twice when the DJ drops a good record. Regulars at Night Owl say if he clicks three times, the next round is on the house. (It isn't.)",
    ability: { type: "category_xp_bonus", name: "Night Owl", description: "Earn 20% extra XP at nightlife and entertainment spots.", categories: ["nightlife", "entertainment", "gaming"], percent: 20, maxPerCheckin: 30 },
    stages: [
      { name: "Tiki", minLevel: 1, description: "Small enough to hide behind a menu." },
      { name: "Butiki", minLevel: 5, description: "Glows faintly under the neon." },
      { name: "Tuko Lord", minLevel: 10, description: "Its call echoes down Poblacion's alleys." },
    ],
  },
  {
    key: "pawikan", name: "Pawikan", title: "The Long-Journey Turtle", rarity: "RARE", category: "fitness", business: "bloom-fitness-bgc", art: "pawikan", templateKey: "pawikan", maxLevel: 10,
    personality: "Patient, calm and in it for the long run.",
    lore: "Pawikan swam all the way from Tawi-Tawi to join the sunrise run club. Slow and steady, she has never missed a morning.",
    ability: { type: "return_bonus", name: "Homecoming", description: "Earn 20% extra XP when you return to places you've visited before.", percent: 20, maxPerCheckin: 25 },
    stages: [
      { name: "Hatchling", minLevel: 1, description: "Just made it to the shore." },
      { name: "Pawikan", minLevel: 5, description: "Rides the warm currents with ease." },
      { name: "Elder Pawikan", minLevel: 10, description: "Has seen every island twice." },
    ],
  },
  {
    key: "butanding", name: "Butanding", title: "The Gentle Giant", rarity: "EPIC", category: "food", business: "salcedo-saturday-market", art: "butanding", maxLevel: 10,
    personality: "Enormous, gentle and happiest in a crowd.",
    lore: "Butanding drifts through the Saturday market like it's warm Donsol water, spots on her back glittering like string lights. Vendors swear sales go up when she's around.",
    ability: { type: "discovery_bonus", name: "Wanderer", description: "Earn 25% extra XP when you discover a brand-new place.", percent: 25, maxPerCheckin: 40 },
    stages: [
      { name: "Pating Liit", minLevel: 1, description: "A spotted little shark the size of a pandesal." },
      { name: "Butanding", minLevel: 5, description: "Glides gently between the stalls." },
      { name: "Donsol Dream", minLevel: 10, description: "Her spots shine like a sky full of stars." },
    ],
  },
  {
    key: "sarimanok", name: "Sarimanok", title: "The Legendary Bird", rarity: "LEGENDARY", category: "travel", business: "intramuros-heritage-walks", art: "sarimanok", maxLevel: 20,
    personality: "Proud, radiant and a keeper of old stories.",
    lore: "Said to have flown in from Lanao carrying a fish in its beak and a thousand stories in its feathers, the Sarimanok perches on the old walls of Intramuros and only shows itself to patient explorers.",
    ability: { type: "discovery_bonus", name: "Storykeeper", description: "Earn 25% extra XP when you discover a new place.", percent: 25, maxPerCheckin: 40 },
    stages: [
      { name: "Sisiw ng Lanao", minLevel: 1, description: "A chick with one bright feather." },
      { name: "Manok Diwa", minLevel: 5, description: "Its tail begins to swirl with colour." },
      { name: "Sarimanok", minLevel: 10, description: "Plumage of every colour, a fish in its beak." },
      { name: "Sarimanok Ginto", minLevel: 20, description: "Golden, glowing, the stuff of legend." },
    ],
  },
  {
    key: "pilandok", name: "Pilandok", title: "The Clever Mouse-Deer", rarity: "RARE", category: "coffee", art: "pilandok", maxLevel: 10,
    personality: "A trickster with a heart of gold and a nose for hidden cafés.",
    lore: "Nobody adopts Pilandok — Pilandok adopts you, but only after you've proven you know your cafés. Hatches from the Café Hunter quest.",
    ability: { type: "category_xp_bonus", name: "Café Scout", description: "Earn 15% extra XP at coffee shops.", categories: ["coffee"], percent: 15, maxPerCheckin: 20 },
    stages: [
      { name: "Usa Liit", minLevel: 1, description: "Tiny hooves, enormous ears." },
      { name: "Pilandok", minLevel: 5, description: "Quick as a rumour." },
      { name: "Pilandok Pantas", minLevel: 10, description: "Wise, sly and always one step ahead." },
    ],
  },
  {
    key: "parol-maya", name: "Parol Maya", title: "Limited · Christmas 2026", rarity: "LIMITED", category: "lifestyle", art: "maya", maxLevel: 10,
    availableFrom: "2026-12-01T00:00:00+08:00", availableTo: "2027-01-06T23:59:59+08:00",
    personality: "A festive songbird who glows like a parol.",
    lore: "Appears only during the Filipino Christmas season, from the first parol lit in December until Three Kings. Earn her at the Parol Night Market.",
    ability: { type: "group_bonus", name: "Simbang Gabi", description: "Earn bonus XP exploring with friends. Activates when group exploration launches.", percent: 15, requiresFeature: "group_checkins" },
    stages: [
      { name: "Parol Sisiw", minLevel: 1, description: "A star-shaped chick wrapped in capiz." },
      { name: "Parol Maya", minLevel: 5, description: "Glows warm gold at dusk." },
      { name: "Noche Buena", minLevel: 10, description: "A whole star lantern in flight." },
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
}

export const REWARDS: DemoReward[] = [
  { key: "moonlight-signature", business: "moonlight-cafe", kin: "bigbrew", resetsKin: true, title: "Free Moonlight Signature", description: "Max out Bigbrew and your next Moonlight Signature is on us.", terms: "One drink per Kin journey. Dine-in or take-out. Not combinable with other promos.", requirement: { type: "kin_level", level: 10 }, inventory: 100, validityDays: 30 },
  { key: "moonlight-pastry", business: "moonlight-cafe", title: "10% off pastries", description: "Thanks for coming back! Enjoy 10% off any pastry.", terms: "Single use. Pastries only.", requirement: { type: "visits", count: 3 }, inventory: null, validityDays: 30 },
  { key: "lola-halo", business: "lola-nenas-kitchen", kin: "askal", resetsKin: true, title: "Free halo-halo with any meal", description: "Raise Askal to level 10 for Lola's famous halo-halo.", terms: "With any main course. One per Kin journey.", requirement: { type: "kin_level", level: 10 }, inventory: 200, validityDays: 30 },
  { key: "nightowl-fries", business: "night-owl-poblacion", kin: "butiki", title: "Bottomless truffle fries", description: "Reach Butiki level 5 for a bottomless basket on your next visit.", terms: "For the table, one evening. 21+ venue.", requirement: { type: "kin_level", level: 5 }, inventory: 150, validityDays: 21 },
  { key: "bloom-class", business: "bloom-fitness-bgc", title: "Free guest class", description: "Bring a friend to any group class, free.", terms: "Booking required. Subject to class availability.", requirement: { type: "visits", count: 2 }, inventory: 80, validityDays: 45 },
  { key: "salcedo-voucher", business: "salcedo-saturday-market", kin: "butanding", resetsKin: true, title: "₱150 market voucher", description: "Max out Butanding and spend ₱150 at any participating stall.", terms: "Valid at stalls displaying the LIBO sticker. No change given.", requirement: { type: "kin_level", level: 10 }, inventory: 120, validityDays: 30 },
  { key: "kanto-upgrade", business: "kanto-kape", title: "Free size upgrade", description: "Third visit? Your next drink is upsized, on the house.", terms: "Any espresso drink.", requirement: { type: "visits", count: 3 }, inventory: null, validityDays: 30 },
  { key: "intramuros-night", business: "intramuros-heritage-walks", kin: "sarimanok", resetsKin: true, title: "Free Lantern Night Walk", description: "Raise the legendary Sarimanok to level 20 for a free night tour.", terms: "Reservation required. Friday & Saturday nights.", requirement: { type: "kin_level", level: 20 }, inventory: 30, validityDays: 60 },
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
}

export const QUESTS: DemoQuest[] = [
  { slug: "daily-explorer", title: "Daily Explorer", description: "Check in anywhere today.", type: "DAILY", requirements: [{ type: "complete_checkins", count: 1 }], reward: { xp: 50 }, sortOrder: 1 },
  { slug: "weekend-wanderer", title: "Weekend Wanderer", description: "Discover 3 places you've never been to this week.", type: "WEEKLY", requirements: [{ type: "visit_new", count: 3 }], reward: { xp: 500 }, sortOrder: 2 },
  { slug: "weekly-regular", title: "Creature of Habit", description: "Check in 5 times this week.", type: "WEEKLY", requirements: [{ type: "complete_checkins", count: 5 }], reward: { xp: 300 }, sortOrder: 3 },
  { slug: "monthly-1000", title: "Thousand-Step Month", description: "Earn 1,000 XP this month.", type: "MONTHLY", requirements: [{ type: "earn_xp", amount: 1000 }], reward: { xp: 400 }, sortOrder: 4 },
  { slug: "cafe-hunter", title: "Café Hunter", description: "Visit 5 different cafés to hatch a Rare Kin Egg.", type: "SPECIAL", requirements: [{ type: "visit_category", category: "coffee", count: 5, distinct: true }], reward: { xp: 250, kinKey: "pilandok", label: "Rare Kin Egg" }, sortOrder: 5 },
  { slug: "hidden-gems", title: "Hidden Gems", description: "Discover 3 places few explorers have found.", type: "SPECIAL", requirements: [{ type: "visit_hidden_gem", count: 3 }], reward: { xp: 1000 }, sortOrder: 6 },
  { slug: "manila-heritage", title: "Old Manila", description: "Discover 4 places in Manila.", type: "CITY", city: "manila", requirements: [{ type: "visit_city", city: "manila", count: 4 }], reward: { xp: 600 }, sortOrder: 7 },
  { slug: "moonlight-regular", title: "Moonlight Regular", description: "Visit Moonlight Café 3 times.", type: "BUSINESS", business: "moonlight-cafe", requirements: [{ type: "visit_business", businessId: "moonlight-cafe", count: 3, label: "Visit Moonlight Café 3 times" }], reward: { xp: 250 }, sortOrder: 8 },
  { slug: "lola-sunday", title: "Lola's Favourite Apo", description: "Have lunch at Lola Nena's 3 times before the month ends.", type: "BUSINESS", business: "lola-nenas-kitchen", requirements: [{ type: "visit_business", businessId: "lola-nenas-kitchen", count: 3 }], reward: { xp: 300 }, sortOrder: 9, endsInDays: 33 },
  { slug: "parol-night", title: "Parol Night", description: "Attend the Parol Night Market to meet the limited Parol Maya.", type: "EVENT", requirements: [{ type: "attend_event", count: 1 }], reward: { xp: 300, kinKey: "parol-maya", label: "Limited Kin" }, sortOrder: 10, startsInDays: 3, endsInDays: 40 },
];

export const BADGES: { slug: string; name: string; description: string; icon: string; tier: number; criteria: BadgeCriteria; xpReward: number }[] = [
  { slug: "first-discovery", name: "First Discovery", description: "Discover your first place.", icon: "compass", tier: 1, criteria: { type: "distinct_businesses", count: 1 }, xpReward: 25 },
  { slug: "first-checkin", name: "First Check-In", description: "Complete your first verified check-in.", icon: "pin", tier: 1, criteria: { type: "checkins", count: 1 }, xpReward: 0 },
  { slug: "cafe-explorer", name: "Café Explorer", description: "Visit 3 different cafés.", icon: "coffee", tier: 1, criteria: { type: "category_visits", category: "coffee", count: 3 }, xpReward: 50 },
  { slug: "food-hunter", name: "Food Hunter", description: "Eat your way through 3 different food spots.", icon: "utensils", tier: 1, criteria: { type: "category_visits", category: "food", count: 3 }, xpReward: 50 },
  { slug: "city-explorer", name: "City Explorer", description: "Explore 5 different neighbourhoods.", icon: "map", tier: 2, criteria: { type: "neighborhoods", count: 5 }, xpReward: 100 },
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
  hour: number;
  hours: number;
  capacity: number | null;
  rewardKey?: string;
  questSlug?: string;
}

export const EVENTS: DemoEvent[] = [
  { business: "moonlight-cafe", name: "Acoustic Night at Moonlight", description: "Local singer-songwriters, candlelight and Bigbrew's favourite blend. Check in during the show for double Kin vibes.", inDays: 0, hour: 19, hours: 4, capacity: 40 },
  { business: "salcedo-saturday-market", name: "Salcedo Saturday Market", description: "The weekly food crawl. Lechon, kakanin, fresh produce and new stalls every week.", inDays: 0, hour: 7, hours: 7, capacity: null },
  { business: "intramuros-heritage-walks", name: "Lantern Night Walk", description: "A storyteller-led walk along the walls by lantern light. Ends with tsokolate at Plaza San Luis.", inDays: 6, hour: 19, hours: 2, capacity: 20 },
  { business: "salcedo-saturday-market", name: "Parol Night Market", description: "A special twilight edition of the market with parol makers, carolers and the limited Parol Maya Kin.", inDays: 5, hour: 17, hours: 5, capacity: 500, questSlug: "parol-night" },
  { business: "arcade-tambayan", name: "Tambayan Fight Night", description: "Weekly fighting-game tournament. Bring your stick. Spectators welcome.", inDays: 2, hour: 19, hours: 4, capacity: 64 },
];

/** Demo explorers. Jade's journey is designed to sit one visit away from maxing Bigbrew. */
export const EXPLORERS = [
  { email: "jade@demo.libo.app", username: "jade", displayName: "Jade", city: "manila", interests: ["coffee", "food", "arts", "travel"], bio: "Chasing the perfect pour-over across Manila ☕" },
  { email: "migs@demo.libo.app", username: "migs", displayName: "Migs", city: "makati", interests: ["nightlife", "food"], bio: "Poblacion after dark." },
  { email: "bea@demo.libo.app", username: "bea.explores", displayName: "Bea", city: "quezon-city", interests: ["arts", "coffee"], bio: "Bookshops and bad puns." },
  { email: "paolo@demo.libo.app", username: "paolo", displayName: "Paolo", city: "bgc", interests: ["fitness", "coffee"], bio: null },
  { email: "ria@demo.libo.app", username: "ria", displayName: "Ria", city: "pasig", interests: ["food", "family"], bio: "Kapitolyo local." },
  { email: "enzo@demo.libo.app", username: "enzo", displayName: "Enzo", city: "quezon-city", interests: ["gaming", "entertainment"], bio: null },
  { email: "kat@demo.libo.app", username: "kat", displayName: "Kat", city: "manila", interests: ["travel", "arts"], bio: "Heritage nerd." },
  { email: "luis@demo.libo.app", username: "luis", displayName: "Luis", city: "makati", interests: ["food", "shopping"], bio: null },
];

export const REVIEWS: { business: string; by: string; rating: number; body: string }[] = [
  { business: "moonlight-cafe", by: "bea@demo.libo.app", rating: 5, body: "The Moonlight Signature is dangerous. Stayed till closing writing my thesis and nobody rushed me." },
  { business: "moonlight-cafe", by: "kat@demo.libo.app", rating: 5, body: "Best late-night coffee in Malate. Bigbrew evolved on my fifth visit and I may have squealed." },
  { business: "moonlight-cafe", by: "migs@demo.libo.app", rating: 4, body: "Great beans, cozy vibe. Gets packed after 9 on weekends." },
  { business: "lola-nenas-kitchen", by: "ria@demo.libo.app", rating: 5, body: "Tastes exactly like Sunday at my lola's. The kare-kare is the real deal." },
  { business: "binondo-dumpling-house", by: "kat@demo.libo.app", rating: 5, body: "Watch them fold the dumplings by the window. Go early, the queue is real." },
  { business: "night-owl-poblacion", by: "migs@demo.libo.app", rating: 5, body: "Calamansi sour + vinyl set on the terrace = perfect Friday." },
  { business: "salcedo-saturday-market", by: "luis@demo.libo.app", rating: 4, body: "Come hungry. The lechon stall at the back corner is the move." },
  { business: "intramuros-heritage-walks", by: "kat@demo.libo.app", rating: 5, body: "Our guide made Fort Santiago come alive. The lantern walk is magical." },
  { business: "bloom-fitness-bgc", by: "paolo@demo.libo.app", rating: 5, body: "Sunrise run club is the best way to start a BGC morning." },
  { business: "arcade-tambayan", by: "enzo@demo.libo.app", rating: 5, body: "Restored cabinets in perfect condition. Fight night crowd is hype." },
  { business: "habi-coffee", by: "bea@demo.libo.app", rating: 4, body: "Big tables, cheap barako, fast wifi. Student heaven." },
  { business: "maginhawa-bookshop", by: "bea@demo.libo.app", rating: 5, body: "Found a first-edition Nick Joaquin for ₱300. Maya agrees this is home." },
  { business: "ugat-ceramics", by: "ria@demo.libo.app", rating: 5, body: "My bowl came out lopsided and I love it. Teachers are so patient." },
];
