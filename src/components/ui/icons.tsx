import {
  Award, Bag, Coffee, Compass, Crown, Dumbbell, Gamepad2, Gem, Gift, Leaf, Map, MapPin, Moon, Palette, ShoppingBag, Sparkles, Sun, Ticket, Trophy, Users, UtensilsCrossed, type LucideProps,
} from "./lucide";

const CATEGORY: Record<string, React.ComponentType<LucideProps>> = {
  coffee: Coffee, utensils: UtensilsCrossed, bag: ShoppingBag, ticket: Ticket, dumbbell: Dumbbell, compass: Compass,
  palette: Palette, leaf: Leaf, moon: Moon, users: Users, gamepad: Gamepad2, sparkles: Sparkles,
};
const BADGE: Record<string, React.ComponentType<LucideProps>> = {
  compass: Compass, pin: MapPin, coffee: Coffee, utensils: UtensilsCrossed, map: Map, sun: Sun, gem: Gem, crown: Crown, gift: Gift, sparkles: Sparkles, trophy: Trophy,
};

export function CategoryIcon({ name, ...props }: { name: string } & LucideProps) {
  const I = CATEGORY[name] ?? Bag;
  return <I aria-hidden {...props} />;
}
export function BadgeIcon({ name, ...props }: { name: string } & LucideProps) {
  const I = BADGE[name] ?? Award;
  return <I aria-hidden {...props} />;
}
